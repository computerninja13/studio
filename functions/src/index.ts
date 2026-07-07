
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * Cloud Function to handle high-level Authentication account deletion.
 * Document deletion is now handled on the client-side for better reliability.
 */
export const deleteUser = onCall({ region: "us-central1", cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
  }

  const callerUid = request.auth.uid;
  const uidToDelete = request.data?.uid;

  if (!uidToDelete) {
    throw new HttpsError("invalid-argument", "The function must be called with a 'uid' argument.");
  }

  logger.info(`[deleteUser] Start: Admin ${callerUid} attempting Auth removal for: ${uidToDelete}`);

  try {
    // 1. Verify Authorization
    const db = admin.firestore();
    const callerDoc = await db.collection("users").doc(callerUid).get();
    
    if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
        logger.warn(`[deleteUser] Unauthorized attempt by user: ${callerUid}`);
        throw new HttpsError("permission-denied", "Only administrators can perform this action.");
    }

    // 2. Attempt Authentication Deletion
    try {
      logger.info(`[deleteUser] Calling admin.auth().deleteUser(${uidToDelete})`);
      await admin.auth().deleteUser(uidToDelete);
      logger.info(`[deleteUser] Auth account removed successfully.`);
      return { 
        success: true, 
        authDeleted: true,
        message: "Login account successfully removed." 
      };
    } catch (authError: any) {
      if (authError.code === "auth/user-not-found") {
        logger.info(`[deleteUser] Auth record already missing. No action needed.`);
        return { success: true, authDeleted: true, message: "Login account was already removed." };
      }
      
      // If it fails due to restricted service account permissions, we log it and return false
      logger.error(`[deleteUser] Auth Deletion FAILED. This usually indicates restricted Identity Platform permissions. Error: ${authError.message}`);
      return { 
        success: false, 
        authDeleted: false,
        message: `Could not remove login account from the authentication server: ${authError.message}`
      };
    }

  } catch (error: any) {
    logger.error(`[deleteUser] Critical Function failure:`, error);
    if (error instanceof HttpsError) throw error;
    return {
        success: false,
        message: error.message || "An unexpected server error occurred."
    };
  }
});
