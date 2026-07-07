
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

// Initialize admin SDK
if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Securely deletes a user from Firestore, and attempts to delete from Firebase Auth.
 * This version uses a robust 'soft-fail' strategy: if Auth deletion fails (e.g. permission issues),
 * it logs the specific error but proceeds to clean up Firestore records so the user is removed from UI.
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

  logger.info(`[deleteUser] Start: Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);

  try {
    // 1. Verify Authorization (Admin Check)
    logger.info(`[deleteUser] Verifying admin status for caller UID: ${callerUid}`);
    const callerDoc = await db.collection("users").doc(callerUid).get();
    
    if (!callerDoc.exists) {
        logger.error(`[deleteUser] Caller profile document not found for UID: ${callerUid}`);
        throw new HttpsError("permission-denied", "Administrator profile not found.");
    }
    
    const callerData = callerDoc.data();
    logger.info(`[deleteUser] Caller role retrieved: ${callerData?.role}`);
    
    if (callerData?.role !== "admin") {
      logger.warn(`[deleteUser] Unauthorized attempt by non-admin: ${callerUid}`);
      throw new HttpsError("permission-denied", "Only administrators can perform this action.");
    }

    // 2. Attempt Auth Deletion (SOFT-FAIL)
    let authDeleted = false;
    let authErrorMessage = null;
    try {
      logger.info(`[deleteUser] Attempting Firebase Auth deletion for UID: ${uidToDelete}`);
      await admin.auth().deleteUser(uidToDelete);
      authDeleted = true;
      logger.info(`[deleteUser] Auth record deleted successfully.`);
    } catch (authError: any) {
      authErrorMessage = authError.message || String(authError);
      if (authError.code === "auth/user-not-found") {
        logger.info(`[deleteUser] Auth record for ${uidToDelete} already missing. Proceeding with DB cleanup.`);
        authDeleted = true; // Consider it 'deleted' for the purpose of this flow
      } else {
        // LOG the specific error but DO NOT throw. This allows the DB cleanup to finish.
        // This is crucial if the service account lacks high-level Identity permissions.
        logger.error(`[deleteUser] Auth Deletion FAILED. This usually indicates restricted service account permissions. Error: ${authErrorMessage}`);
      }
    }

    // 3. Database Cleanup (Batch Write)
    // This removes the user from directory, board, and manual lists
    logger.info(`[deleteUser] Executing Firestore cleanup batch for UID: ${uidToDelete}`);
    const batch = db.batch();
    batch.delete(db.collection("users").doc(uidToDelete));
    batch.delete(db.collection("boardMembers").doc(uidToDelete));
    batch.delete(db.collection("manualMembers").doc(uidToDelete));

    await batch.commit();
    logger.info(`[deleteUser] Firestore records removed successfully.`);

    return { 
      success: true, 
      authDeleted,
      message: authDeleted 
        ? "Resident and login account successfully removed." 
        : `Resident removed from directory. (Note: Login removal failed on server: ${authErrorMessage})`
    };

  } catch (error: any) {
    logger.error(`[deleteUser] CRITICAL FAILURE for ${uidToDelete}:`, error);
    
    // Instead of letting the function throw a generic "internal" error to the client,
    // we return a structured failure response so the UI can show the details.
    return {
        success: false,
        message: error instanceof HttpsError ? error.message : (error.message || "An unexpected server error occurred.")
    };
  }
});
