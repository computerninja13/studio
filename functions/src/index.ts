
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
 * If Auth deletion fails (e.g. permission issues), it logs the error but still
 * completes the database cleanup to ensure the resident is removed from the UI.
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

  logger.info(`Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);

  try {
    // 1. Verify Authorization (Admin Check)
    const callerDoc = await db.collection("users").doc(callerUid).get();
    if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
      logger.warn(`Unauthorized attempt to delete user by: ${callerUid}`);
      throw new HttpsError("permission-denied", "Only administrators can perform this action.");
    }

    // 2. Attempt Auth Deletion (Non-Blocking Failure)
    let authDeleted = false;
    try {
      await admin.auth().deleteUser(uidToDelete);
      authDeleted = true;
      logger.info(`Successfully deleted Auth record for UID: ${uidToDelete}`);
    } catch (authError: any) {
      if (authError.code === "auth/user-not-found") {
        logger.info(`Auth record for ${uidToDelete} already missing. Skipping.`);
      } else {
        // Log the permission or network error, but DON'T stop the database cleanup
        logger.error(`CRITICAL: Failed to delete Auth record for ${uidToDelete}. Proceeding with DB cleanup.`, authError);
      }
    }

    // 3. Database Cleanup (Batch Write)
    const batch = db.batch();
    batch.delete(db.collection("users").doc(uidToDelete));
    batch.delete(db.collection("boardMembers").doc(uidToDelete));
    batch.delete(db.collection("manualMembers").doc(uidToDelete));

    await batch.commit();
    logger.info(`Database records for ${uidToDelete} successfully removed.`);

    return { 
      success: true, 
      authDeleted,
      message: authDeleted 
        ? "Resident and login account successfully removed." 
        : "Resident removed from directory. Login account removal failed (manual cleanup may be required)." 
    };

  } catch (error: any) {
    logger.error(`Critical failure in deleteUser for ${uidToDelete}:`, error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("internal", error.message || "An unexpected server error occurred.");
  }
});
