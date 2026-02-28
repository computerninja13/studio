'use server';

import { adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';

const MemberDataSchema = z.object({
  name: z.string().min(1, "Name is required."),
  address: z.string().min(1, "Address is required."),
  email: z.string().email("Invalid email format.").optional().or(z.literal('')),
  phone: z.string().optional(),
});

export async function addDirectoryMember(memberData: z.infer<typeof MemberDataSchema>): Promise<{ success: boolean; error?: string; }> {
  try {
    const validatedData = MemberDataSchema.parse(memberData);
    const { name, address, email, phone } = validatedData;
    
    // Generate a new unique ID for the user document
    const newUserRef = adminDb.collection('users').doc();
    const newUserId = newUserRef.id;

    // Use a placeholder email if none is provided. This is required for data consistency.
    const finalEmail = email || `${newUserId}@placeholder.user`;

    const newUserPayload = {
      id: newUserId,
      name,
      address,
      email: finalEmail,
      phone: phone || "",
      avatar: `https://picsum.photos/seed/${newUserId}/100/100`,
      role: 'user',
      approved: true, // Manually added by an admin, so they are pre-approved.
      providerId: 'manual', // Indicates the user was added manually.
      createdAt: Timestamp.now(),
      requestDate: Timestamp.now(),
      notifications: { emailNotifications: false, notificationFrequency: "never" },
      subscriptions: { newsletters: false, events: false, alerts: false },
    };

    await newUserRef.set(newUserPayload);

    return { success: true };

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return { success: false, error: `Invalid data: ${error.errors.map(e => e.message).join(', ')}` };
    }
    // Log the full, detailed error to the server console for deep debugging.
    console.error("Error in addDirectoryMember server action:", error);
    
    // Return the specific error message to the client UI.
    return { success: false, error: error.message || "An unknown server error occurred." };
  }
}
