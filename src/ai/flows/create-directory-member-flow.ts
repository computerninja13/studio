'use server';
import { ai } from '@/ai/genkit';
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

// This is the input for the entire flow
const CreateDirectoryMemberInputSchema = z.object({
  memberData: DirectoryMemberSchema,
  adminUserId: z.string().describe('The Firebase UID of the user attempting to perform this action.'),
});

export type CreateDirectoryMemberInput = z.infer<typeof CreateDirectoryMemberInputSchema>;

export async function createDirectoryMember(input: CreateDirectoryMemberInput): Promise<{ success: boolean; error?: string }> {
  return createDirectoryMemberFlow(input);
}

const createDirectoryMemberFlow = ai.defineFlow(
  {
    name: 'createDirectoryMemberFlow',
    inputSchema: CreateDirectoryMemberInputSchema,
    outputSchema: z.object({ success: z.boolean(), error: z.string().optional() }),
  },
  async ({ memberData, adminUserId }) => {
    try {
      // Step 1: Verify the user making the request is an admin
      const adminUserRef = adminDb.collection('users').doc(adminUserId);
      const adminUserSnap = await adminUserRef.get();

      if (!adminUserSnap.exists || adminUserSnap.data()?.role !== 'admin') {
        return { success: false, error: 'Permission denied. User is not an admin.' };
      }

      // Step 2: User is an admin, proceed to create the new directory member
      // This adds a user document directly to the main users collection.
      const newUserPayload = {
        name: memberData.name,
        address: memberData.address,
        // Provide a placeholder email if one isn't given, as it's required by the schema
        email: memberData.email || `noreply+${Date.now()}@placeholder.user`,
        phone: memberData.phone || '',
        role: 'user',
        approved: true, // They are being added by an admin, so they are pre-approved.
        providerId: 'offline', // Indicates they were added manually by an admin.
        avatar: `https://picsum.photos/seed/${memberData.name.replace(/\s/g, '')}/100/100`,
        createdAt: FieldValue.serverTimestamp(),
        // Set sensible defaults for a manually-added user
        notifications: { emailNotifications: false, notificationFrequency: "never" },
        subscriptions: { newsletters: false, events: false, alerts: false },
      };
      
      await adminDb.collection('users').add(newUserPayload);

      return { success: true };
    } catch (error: any) {
      console.error('Error in createDirectoryMemberFlow:', error);
      return { success: false, error: error.message || 'An unexpected error occurred.' };
    }
  }
);
