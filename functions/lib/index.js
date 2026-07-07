"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAlertNotification = exports.sendTestPush = exports.deleteUser = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

if (admin.apps.length === 0) {
    admin.initializeApp();
}
const db = admin.firestore();
const messaging = admin.messaging();

exports.deleteUser = (0, https_1.onCall)({ region: "us-central1", cors: true }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "The function must be called while authenticated.");
    }
    const callerUid = request.auth.uid;
    const data = request.data || {};
    const uidToDelete = data.uid;
    logger.info(`Admin ${callerUid} initiated deletion of resident: ${uidToDelete}`);
    try {
        const callerDoc = await db.collection("users").doc(callerUid).get();
        const callerData = callerDoc.data();
        if (!callerDoc.exists || callerData?.role !== "admin") {
            logger.warn(`Unauthorized attempt to delete user by: ${callerUid}`);
            throw new https_1.HttpsError("permission-denied", "Only administrators can perform this action.");
        }
        if (!uidToDelete || typeof uidToDelete !== "string") {
            throw new https_1.HttpsError("invalid-argument", "A valid 'uid' string must be provided.");
        }
        try {
            await admin.auth().deleteUser(uidToDelete);
            logger.info(`Deleted auth record for UID: ${uidToDelete}`);
        }
        catch (authError) {
            if (authError.code === "auth/user-not-found") {
                logger.info(`Auth record for ${uidToDelete} not found. Proceeding with database cleanup.`);
            }
            else {
                logger.error(`Error deleting auth user ${uidToDelete}:`, authError);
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
            message: `Resident has been successfully removed from the directory.`
        };
    }
    catch (error) {
        logger.error(`Critical failure in deleteUser for ${uidToDelete}:`, error);
        if (error instanceof https_1.HttpsError) {
            throw error;
        }
        throw new https_1.HttpsError("internal", error.message || "An unexpected server error occurred during deletion.");
    }
});

exports.sendTestPush = (0, https_1.onCall)({ region: "us-central1", cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        throw new https_1.HttpsError("invalid-argument", "The function must be called with a 'token' argument.");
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
    }
    catch (error) {
        logger.error("Error sending test message:", error);
        throw new https_1.HttpsError("unknown", error.message, { code: error.code });
    }
});

exports.sendAlertNotification = (0, firestore_1.onDocumentUpdated)("alerts/{alertId}", async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    if (!beforeData || !afterData)
        return;
    if (beforeData.approved === false && afterData.approved === true) {
        const alertTitle = afterData.title;
        const alertDescription = afterData.description;
        const alertId = event.params.alertId;
        const usersSnapshot = await db.collection("users").where("approved", "==", true).get();
        if (usersSnapshot.empty)
            return;
        const tokensToSend = [];
        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            if (user.subscriptions?.alerts !== false && Array.isArray(user.fcmTokens)) {
                user.fcmTokens.forEach((token) => tokensToSend.push(token));
            }
        });
        if (tokensToSend.length > 0) {
            const uniqueTokens = [...new Set(tokensToSend)];
            const message = {
                tokens: uniqueTokens,
                data: {
                    title: `New Alert: ${alertTitle}`,
                    body: alertDescription,
                    link: `/alerts/${alertId}`,
                },
            };
            try {
                await messaging.sendEachForMulticast(message);
            }
            catch (error) {
                logger.error("Error sending push multicast:", error);
            }
        }
    }
});
