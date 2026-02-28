import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

// Initialize the Firebase Admin SDK in the Cloud Functions environment
initializeApp();
const firestore = getFirestore();

interface AddMemberData {
  name: string;
  address: string;
  email?: string;
  phone?: string;
}

export const addOfflineMember = onCall({ cors: true }, async (request) => {
  // 1. Check if a user is authenticated
  if (!request.auth) {
    logger.error("addOfflineMember called without authentication.");
    throw new HttpsError("unauthenticated", "You must be logged in to perform this action.");
  }

  // 2. Check if the authenticated user is an administrator
  const adminUid = request.auth.uid;
  const adminDocRef = firestore.collection("users").doc(adminUid);
  
  let isAdmin = false;
  try {
    const adminDoc = await adminDocRef.get();
    if (adminDoc.exists && adminDoc.data()?.role === "admin") {
      isAdmin = true;
    }
  } catch (err) {
    logger.error(`Error checking admin status for UID: ${adminUid}`, err);
    throw new HttpsError("internal", "An error occurred while verifying your permissions.");
  }

  if (!isAdmin) {
    logger.warn(`Non-admin user ${adminUid} attempted to call addOfflineMember.`);
    throw new HttpsError("permission-denied", "You do not have permission to perform this action.");
  }

  // 3. Validate the data passed to the function
  const { name, address, email, phone } = request.data as AddMemberData;
  if (!name || !address) {
    throw new HttpsError("invalid-argument", "The function must be called with 'name' and 'address' arguments.");
  }

  // 4. Perform the privileged write operation using the Admin SDK
  try {
    const newUserId = firestore.collection("users").doc().id; // Generate a random ID
    const newUserRef = firestore.collection("users").doc(newUserId);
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

    logger.info(`Admin ${adminUid} successfully added new member ${newUserId} (${name}).`);
    return { success: true, userId: newUserId };

  } catch (error) {
    logger.error("Error creating new user in Firestore:", error);
    throw new HttpsError("internal", "An unexpected error occurred while creating the user.");
  }
});
