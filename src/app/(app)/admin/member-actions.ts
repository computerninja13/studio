'use server';

import { z } from 'zod';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// This is the data for the new member being created
const DirectoryMemberSchema = z.object({
  name: z.string(),
  address: z.string(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().optional(),
});

// This is the input for the entire action
const CreateDirectoryMemberInputSchema = z.object({
  memberData: DirectoryMemberSchema,
  adminUserId: z.string().describe('The Firebase UID of the user attempting to perform this action.'),
});

export type CreateDirectoryMemberInput = z.infer<typeof CreateDirectoryMemberInputSchema>;

// This is a standard Next.js Server Action and has no dependency on Genkit.
export async function createDirectoryMember(input: CreateDirectoryMemberInput): Promise<{ success: boolean; error?: string }> {
  console.log('createDirectoryMember server action started.');
  try {
    // We explicitly parse the input to ensure it's valid.
    const { memberData, adminUserId } = CreateDirectoryMemberInputSchema.parse(input);
    console.log('Input parsed successfully.');

    // Step 1: Verify the user making the request is an admin
    const adminUserRef = adminDb.collection('users').doc(adminUserId);
    const adminUserSnap = await adminUserRef.get();
    console.log('Admin user check complete. Admin exists:', adminUserSnap.exists);

    if (!adminUserSnap.exists || adminUserSnap.data()?.role !== 'admin') {
      console.error('Permission denied. User is not an admin.');
      return { success: false, error: 'Permission denied. User is not an admin.' };
    }
    console.log('User is confirmed as an admin.');

    // Step 2: User is an admin, proceed to create the new directory member
    const newUserPayload = {
      name: memberData.name,
      address: memberData.address,
      email: memberData.email || `noreply+${Date.now()}@placeholder.user`,
      phone: memberData.phone || '',
      role: 'user',
      approved: true, 
      providerId: 'offline',
      avatar: `https://picsum.photos/seed/${memberData.name.replace(/\s/g, '')}/100/100`,
      createdAt: FieldValue.serverTimestamp(),
      notifications: { emailNotifications: false, notificationFrequency: "never" },
      subscriptions: { newsletters: false, events: false, alerts: false },
    };
    
    console.log('Payload created. Attempting to add document to Firestore...');
    await adminDb.collection('users').add(newUserPayload);
    console.log('Document added successfully to Firestore.');

    return { success: true };
  } catch (error: any) {
    console.error('Error in createDirectoryMember:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: `Invalid input: ${error.errors.map(e => e.message).join(', ')}` };
    }
    return { success: false, error: error.message || 'An unexpected error occurred.' };
  }
}
