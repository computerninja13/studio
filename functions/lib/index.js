
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAlertNotification = exports.sendTestPush = exports.deleteUser = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const resend_1 = require("resend");
admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
const isUserAdmin = async (uid) => {
    if (!uid)
        return false;
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        return userDoc.exists && userDoc.data()?.role === 'admin';
    }
    catch (error) {
        logger.error(`Error checking admin status for UID: ${uid}`, error);
        return false;
    }
};
exports.deleteUser = (0, https_1.onCall)({ cors: true }, async (request) => {
    if (!request.auth || !(await isUserAdmin(request.auth.uid))) {
        throw new https_1.https_1.HttpsError('permission-denied', 'You must be an admin to perform this action.');
    }
    const uidToDelete = request.data.uid;
    if (!uidToDelete || typeof uidToDelete !== 'string') {
        throw new https_1.https_1.HttpsError('invalid-argument', 'The function must be called with a "uid" string.');
    }
    try {
        logger.log(`Admin ${request.auth.uid} is deleting resident: ${uidToDelete}`);
        try {
            await admin.auth().deleteUser(uidToDelete);
            logger.log(`Deleted auth record for: ${uidToDelete}`);
        }
        catch (authError) {
            if (authError.code === 'auth/user-not-found') {
                logger.log(`Auth user ${uidToDelete} not found, skipping auth deletion.`);
            }
            else {
                logger.error(`Auth deletion failed for ${uidToDelete}:`, authError);
            }
        }
        const batch = db.batch();
        batch.delete(db.collection('users').doc(uidToDelete));
        batch.delete(db.collection('boardMembers').doc(uidToDelete));
        batch.delete(db.collection('manualMembers').doc(uidToDelete));
        await batch.commit();
        logger.log(`Successfully removed resident ${uidToDelete} from Firestore.`);
        return { success: true, message: `Resident ${uidToDelete} removed.` };
    }
    catch (error) {
        logger.error(`Failed to delete user ${uidToDelete}:`, error);
        throw new https_1.https_1.HttpsError('internal', error.message || 'An internal error occurred during deletion.');
    }
});
exports.sendTestPush = (0, https_1.onCall)({ cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        throw new https_1.https_1.HttpsError('invalid-argument', "The function must be called with a 'token' argument.");
    }
    const message = {
        token: token,
        data: {
            title: "Test Notification",
            body: "This is a test push notification from your application.",
            link: '/admin/push-test'
        },
    };
    try {
        const response = await messaging.send(message);
        return { success: true, response: response };
    }
    catch (error) {
        logger.error("Error sending test message:", error);
        throw new https_1.https_1.HttpsError('unknown', error.message, { code: error.code });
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
        const usersSnapshot = await db.collection("users").where('approved', '==', true).get();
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
