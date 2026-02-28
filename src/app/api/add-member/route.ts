import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';

// This is the same schema from the original server action.
const MemberDataSchema = z.object({
  name: z.string().min(1, "Name is required."),
  address: z.string().min(1, "Address is required."),
  email: z.string().email("Invalid email format.").optional().or(z.literal('')),
  phone: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = MemberDataSchema.parse(body);
    const { name, address, email, phone } = validatedData;
    
    const newUserRef = adminDb.collection('users').doc();
    const newUserId = newUserRef.id;

    const finalEmail = email || `${newUserId}@placeholder.user`;

    const newUserPayload = {
      id: newUserId,
      name,
      address,
      email: finalEmail,
      phone: phone || "",
      avatar: `https://picsum.photos/seed/${newUserId}/100/100`,
      role: 'user',
      approved: true,
      providerId: 'manual',
      createdAt: Timestamp.now(),
      requestDate: Timestamp.now(),
      notifications: { emailNotifications: false, notificationFrequency: "never" },
      subscriptions: { newsletters: false, events: false, alerts: false },
    };

    await newUserRef.set(newUserPayload);

    return NextResponse.json({ success: true }, { status: 200 });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: `Invalid data: ${error.errors.map(e => e.message).join(', ')}` }, { status: 400 });
    }
    
    console.error("Error in /api/add-member:", error);
    
    return NextResponse.json({ success: false, error: error.message || "An unknown server error occurred." }, { status: 500 });
  }
}
