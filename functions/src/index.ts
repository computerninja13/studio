
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import * as cors from 'cors';

// Initialize the Firebase Admin SDK in the Cloud Functions environment
initializeApp();
const firestore = getFirestore();
const authAdmin = getAuth();

// Initialize CORS middleware
const corsHandler = cors({ origin: true });


interface AddMemberData {
  name: string;
  address: string;
  email?: string;
  phone?: string;
}

export const addOfflineMember = onRequest((request, response) => {
  // Handle CORS preflight requests and all other requests
  corsHandler(request, response, async () => {

    // End preflight requests here by sending a 204.
    // This will allow the browser to proceed with the actual POST request.
    if (request.method === 'OPTIONS') {
        response.status(204).send('');
        return;
    }

    if (request.method !== 'POST') {
      response.status(405).send('Method Not Allowed');
      return;
    }

    // 1. Verify Firebase Auth token
    const idToken = request.headers.authorization?.split('Bearer ')[1];
    if (!idToken) {
      logger.error("addOfflineMember called without authentication token.");
      response.status(401).send('Unauthorized: No token provided.');
      return;
    }

    let decodedToken;
    try {
      decodedToken = await authAdmin.verifyIdToken(idToken);
    } catch (err) {
      logger.error(`Error verifying auth token`, err);
      response.status(401).send('Unauthorized: Invalid token.');
      return;
    }
    
    // 2. Check if the authenticated user is an administrator
    const adminUid = decodedToken.uid;
    const adminDocRef = firestore.collection("users").doc(adminUid);
    
    let isAdmin = false;
    try {
      const adminDoc = await adminDocRef.get();
      if (adminDoc.exists && adminDoc.data()?.role === "admin") {
        isAdmin = true;
      }
    } catch (err) {
      logger.error(`Error checking admin status for UID: ${adminUid}`, err);
      response.status(500).send("Internal Server Error: Could not verify permissions.");
      return;
    }

    if (!isAdmin) {
      logger.warn(`Non-admin user ${adminUid} attempted to call addOfflineMember.`);
      response.status(403).send("Permission Denied: You do not have permission to perform this action.");
      return;
    }

    // 3. Validate the data passed to the function
    const { name, address, email, phone } = request.body as AddMemberData;
    if (!name || !address) {
      response.status(400).send("Bad Request: The function must be called with 'name' and 'address' arguments.");
      return;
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
      response.status(200).json({ success: true, userId: newUserId });
    } catch (error) {
      logger.error("Error creating new user in Firestore:", error);
      response.status(500).send("Internal Server Error: Could not create user.");
    }
  });
});
