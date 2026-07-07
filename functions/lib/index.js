
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = void 0;
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

if (admin.apps.length === 0) {
    admin.initializeApp();
}

exports.deleteUser = (0, https_1.onCall)({ region: "us-central1", cors: true }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "The function must be called while authenticated.");
    }
    const callerUid = request.auth.uid;
    const uidToDelete = (request.data && request.data.uid) ? request.data.uid : null;
    if (!uidToDelete) {
        throw new https_1.HttpsError("invalid-argument", "The function must be called with a 'uid' argument.");
    }
    logger.info(`[deleteUser] Admin ${callerUid} attempting Auth removal for: ${uidToDelete}`);
    try {
        const db = admin.firestore();
        const callerDoc = await db.collection("users").doc(callerUid).get();
        if (!callerDoc.exists || (callerDoc.data() && callerDoc.data().role !== "admin")) {
            throw new https_1.HttpsError("permission-denied", "Only administrators can perform this action.");
        }
        try {
            await admin.auth().deleteUser(uidToDelete);
            return { success: true, authDeleted: true, message: "Login account removed." };
        }
        catch (authError) {
            if (authError.code === "auth/user-not-found") {
                return { success: true, authDeleted: true, message: "Login account already missing." };
            }
            logger.error(`[deleteUser] Auth removal failed: ${authError.message}`);
            return { success: false, authDeleted: false, message: authError.message };
        }
    }
    catch (error) {
        logger.error(`[deleteUser] Fatal error:`, error);
        if (error instanceof https_1.HttpsError) throw error;
        return { success: false, message: error.message || "Unknown error" };
    }
});
