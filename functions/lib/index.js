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
    const uidToDelete = (request.data && request.data.uid) ? request.data.uid : null;
    if (!uidToDelete) {
        throw new https_1.HttpsError("invalid-argument", "The function must be called with a 'uid' argument.");
    }
    logger.info(`[deleteUser] Start: Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);
    try {
        logger.info(`[deleteUser] Verifying admin status for caller UID: ${callerUid}`);
        const callerDoc = await db.collection("users").doc(callerUid).get();
        if (!callerDoc.exists) {
            logger.error(`[deleteUser] Caller profile document not found for UID: ${callerUid}`);
            throw new https_1.HttpsError("permission-denied", "Administrator profile not found in database.");
        }
        const callerData = callerDoc.data();
        logger.info(`[deleteUser] Caller role retrieved: ${callerData === null || callerData === void 0 ? void 0 : callerData.role}`);
        if ((callerData === null || callerData === void 0 ? void 0 : callerData.role) !== "admin") {
            logger.warn(`[deleteUser] Unauthorized attempt by non-admin: ${callerUid}`);
            throw new https_1.HttpsError("permission-denied", "Only administrators can perform this action.");
        }
        let authDeleted = false;
        let authErrorMessage = null;
        try {
            logger.info(`[deleteUser] Attempting Firebase Auth deletion for UID: ${uidToDelete}`);
            await admin.auth().deleteUser(uidToDelete);
            authDeleted = true;
            logger.info(`[deleteUser] Auth record deleted successfully.`);
        }
        catch (authError) {
            authErrorMessage = authError.message || String(authError);
            if (authError.code === "auth/user-not-found") {
                logger.info(`[deleteUser] Auth record for ${uidToDelete} already missing. Proceeding with DB cleanup.`);
                authDeleted = true;
            }
            else {
                logger.error(`[deleteUser] Auth Deletion FAILED. This usually indicates restricted service account permissions. Error: ${authErrorMessage}`);
            }
        }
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
                : "Resident removed from directory. (Note: Login removal failed on server: " + authErrorMessage + ")"
        };
    }
    catch (error) {
        logger.error(`[deleteUser] CRITICAL FAILURE for ${uidToDelete}:`, error);
        return {
            success: false,
            message: error instanceof https_1.HttpsError ? error.message : (error.message || "An unexpected server error occurred.")
        };
    }
});
