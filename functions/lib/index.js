
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = void 0;
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

if (admin.apps.length === 0) {
    admin.initializeApp();
}
const db = admin.firestore();

exports.deleteUser = (0, https_1.onCall)({ region: "us-central1", cors: true }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "The function must be called while authenticated.");
    }
    const callerUid = request.auth.uid;
    const uidToDelete = request.data?.uid;
    if (!uidToDelete) {
        throw new https_1.HttpsError("invalid-argument", "The function must be called with a 'uid' argument.");
    }
    logger.info(`Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);
    try {
        const callerDoc = await db.collection("users").doc(callerUid).get();
        if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
            logger.warn(`Unauthorized attempt to delete user by: ${callerUid}`);
            throw new https_1.HttpsError("permission-denied", "Only administrators can perform this action.");
        }
        let authDeleted = false;
        try {
            await admin.auth().deleteUser(uidToDelete);
            authDeleted = true;
            logger.info(`Successfully deleted Auth record for UID: ${uidToDelete}`);
        }
        catch (authError) {
            if (authError.code === "auth/user-not-found") {
                logger.info(`Auth record for ${uidToDelete} already missing. Skipping.`);
            }
            else {
                logger.error(`Backend Permission Issue: Failed to delete Auth record for ${uidToDelete}. Proceeding with DB cleanup.`, authError);
            }
        }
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
                : "Resident removed from directory. Login account removal failed (manual cleanup in Firebase Console may be required)."
        };
    }
    catch (error) {
        logger.error(`Critical failure in deleteUser for ${uidToDelete}:`, error);
        if (error instanceof https_1.HttpsError)
            throw error;
        throw new https_1.HttpsError("internal", error.message || "An unexpected server error occurred.");
    }
});
