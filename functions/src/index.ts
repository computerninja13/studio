import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

// Initialize admin SDK
if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();
const messaging = admin.messaging();

/**
 * Securely deletes a user from both Firebase Auth and Firestore.
 * This is an administrative function.
 */
export const deleteUser = onCall({ region: "us-central1", cors: true }, async (request) => {
  // 1. Verify Authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
  }

  const callerUid = request.auth.uid;
  const uidToDelete = request.data.uid;

  logger.log(`Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);

  try {
    // 2. Verify Authorization (Admin Check)
    const callerDoc = await db.collection("users").doc(callerUid).get();
    const callerData = callerDoc.data();
    
    if (!callerDoc.exists || callerData?.role !== "admin") {
      logger.warn(`Unauthorized attempt to delete user by: ${callerUid}`);
      throw new HttpsError("permission-denied", "Only administrators can perform this action.");
    }

    if (!uidToDelete || typeof uidToDelete !== "string") {
      throw new HttpsError("invalid-argument", 'A valid "uid" string must be provided.');
    }

    // 3. Delete from Firebase Authentication
    // We handle the "not-found" case gracefully to allow database cleanup of ghost accounts.
    try {
      await admin.auth().deleteUser(uidToDelete);
      logger.log(`Deleted auth record for UID: ${uidToDelete}`);
    } catch (authError: any) {
      if (authError.code === "auth/user-not-found") {
        logger.log(`Auth record for ${uidToDelete} not found. Proceeding with database cleanup.`);
      } else {
        logger.error(`Error deleting auth user ${uidToDelete}:`, authError);
        // We don't throw here so we can still attempt to clean up the Firestore records
      }
    }

    // 4. Delete from all database collections (Batch Write)
    const batch = db.batch();
    
    // Root resident document
    batch.delete(db.collection("users").doc(uidToDelete));
    
    // Board member record
    batch.delete(db.collection("boardMembers").doc(uidToDelete));
    
    // Manual member record (in case it was linked or a duplicate)
    batch.delete(db.collection("manualMembers").doc(uidToDelete));

    await batch.commit();
    logger.log(`Database records for ${uidToDelete} successfully removed.`);

    return { 
      success: true, 
      message: `Resident ${uidToDelete} has been successfully removed from the directory.` 
    };

  } catch (error: any) {
    logger.error(`Critical failure in deleteUser for ${uidToDelete}:`, error);
    
    // Ensure we return a structured HttpsError
    if (error instanceof HttpsError) {
      throw error;
    }
    
    throw new HttpsError("internal", error.message || "An unexpected server error occurred during deletion.");
  }
});

/**
 * Diagnostic tool to send a test push notification.
 */
export const sendTestPush = onCall({ region: "us-central1", cors: true }, async (request) => {
  const token = request.data.token;
  if (!token) {
    throw new HttpsError("invalid-argument", "The function must be called with a 'token' argument.");
  }

  const message = {
    token: token,
    data: {
      title: "Test Notification",
      body: "This is a test push notification from your application.",
      link: "/admin/push-test",
    },
  };

  try {
    const response = await messaging.send(message);
    return { success: true, response: response };
  } catch (error: any) {
    logger.error("Error sending test message:", error);
    throw new HttpsError("unknown", error.message, { code: error.code });
  }
});

/**
 * Handles PUSH notifications when an alert is approved.
 */
export const sendAlertNotification = onDocumentUpdated("alerts/{alertId}", async (event) => {
  const beforeData = event.data?.before.data();
  const afterData = event.data?.after.data();

  if (!beforeData || !afterData) return;

  if (beforeData.approved === false && afterData.approved === true) {
    const alertTitle = afterData.title;
    const alertDescription = afterData.description;
    const alertId = event.params.alertId;

    const usersSnapshot = await db.collection("users").where("approved", "==", true).get();

    if (usersSnapshot.empty) return;

    const tokensToSend: string[] = [];
    usersSnapshot.forEach((userDoc) => {
      const user = userDoc.data();
      if (user.subscriptions?.alerts !== false && Array.isArray(user.fcmTokens)) {
        user.fcmTokens.forEach((token: string) => tokensToSend.push(token));
      }
    });

    if (tokensToSend.length > 0) {
      const uniqueTokens = [...new Set(tokensToSend)];
      const message: admin.messaging.MulticastMessage = {
        tokens: uniqueTokens,
        data: {
          title: `New Alert: ${alertTitle}`,
          body: alertDescription,
          link: `/alerts/${alertId}`,
        },
      };

      try {
        await messaging.sendEachForMulticast(message);
      } catch (error) {
        logger.error("Error sending push multicast:", error);
      }
    }
  }
});
