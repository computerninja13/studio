"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAlertNotification = exports.sendTestPush = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
exports.sendTestPush = (0, https_1.onCall)({ cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        logger.error("No token provided in the request.");
        // Use HttpsError to send a structured error back to the client. This is the correct way.
        throw new https_1.HttpsError('invalid-argument', "The function must be called with a 'token' argument.");
    }
    logger.log(`Received request to send test push to token: ${token}`);
    const message = {
        token: token,
        notification: {
            title: "Test Notification",
            body: "This is a test push notification from your application.",
        },
        webpush: {
            notification: { icon: "/logo.svg" },
        },
    };
    try {
        const response = await messaging.send(message);
        logger.log("Successfully sent test message:", response);
        return { success: true, response: response };
    }
    catch (error) {
        logger.error("Error sending test message:", error);
        // Throw a structured HttpsError. The client SDK will catch this and expose it in the catch block.
        // This prevents the function from crashing and causing a CORS error.
        throw new https_1.HttpsError('unknown', error.message, { code: error.code });
    }
});
exports.sendAlertNotification = (0, firestore_1.onDocumentUpdated)("alerts/{alertId}", async (event) => {
    var _a, _b;
    logger.log("sendAlertNotification triggered for alert ID:", event.params.alertId);
    const beforeData = (_a = event.data) === null || _a === void 0 ? void 0 : _a.before.data();
    const afterData = (_b = event.data) === null || _b === void 0 ? void 0 : _b.after.data();
    if (!beforeData || !afterData) {
        logger.log("Event data is missing, exiting function.");
        return;
    }
    logger.log("Data before:", { beforeData });
    logger.log("Data after:", { afterData });
    // Check if the alert was just approved
    if (beforeData.approved === false && afterData.approved === true) {
        const alertTitle = afterData.title;
        const alertDescription = afterData.description;
        logger.log(`Alert "${alertTitle}" approved. Querying for subscribed users.`);
        // 1. Get all approved users who have notifications enabled.
        const usersSnapshot = await db.collection("users")
            .where('approved', '==', true)
            .get();
        if (usersSnapshot.empty) {
            logger.log("No approved users found to send notifications to.");
            return;
        }
        const tokensToSend = [];
        const tokenOwnerMap = new Map(); // Map token to userId for cleanup
        // 2. Filter users in code
        usersSnapshot.forEach((userDoc) => {
            var _a;
            const user = userDoc.data();
            const userId = userDoc.id;
            logger.log("Processing user:", { userId, user });
            const isSubscribedToAlerts = ((_a = user.subscriptions) === null || _a === void 0 ? void 0 : _a.alerts) === true;
            const hasPushTokens = user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0;
            if (isSubscribedToAlerts && hasPushTokens) {
                logger.log(`-> User ${userId} is subscribed and has tokens. Adding to send list.`);
                user.fcmTokens.forEach((token) => {
                    tokensToSend.push(token);
                    tokenOwnerMap.set(token, userId);
                });
            }
            else {
                if (!isSubscribedToAlerts) {
                    logger.log(`-> Skipping user ${userId}: Not subscribed to alerts.`);
                }
                if (!hasPushTokens) {
                    logger.log(`-> Skipping user ${userId}: No push tokens found.`);
                }
            }
        });
        if (tokensToSend.length === 0) {
            logger.log("Finished processing. No users with both alert subscriptions and push tokens were found.");
            return;
        }
        const uniqueTokens = [...new Set(tokensToSend)];
        const projectId = process.env.GCP_PROJECT || "studio-2619566836-c0e28";
        const appUrl = `https://${projectId}.web.app`;
        logger.log(`Attempting to send push notification to ${uniqueTokens.length} unique tokens individually.`);
        const sendPromises = uniqueTokens.map(token => {
            const message = {
                token: token,
                notification: {
                    title: `New Alert: ${alertTitle}`,
                    body: alertDescription,
                },
                webpush: {
                    notification: { icon: "/logo.svg" },
                    fcmOptions: { link: `${appUrl}/alerts` },
                },
            };
            // Return the promise from messaging.send()
            return messaging.send(message);
        });
        try {
            // Use Promise.allSettled to wait for all sends to complete, regardless of success or failure
            const results = await Promise.allSettled(sendPromises);
            let successCount = 0;
            const tokensToRemove = [];
            results.forEach((result, index) => {
                const token = uniqueTokens[index];
                if (result.status === 'fulfilled') {
                    successCount++;
                    logger.log(`Successfully sent message to token: ${token.substring(0, 20)}...`);
                }
                else {
                    // result.status is 'rejected'
                    const error = result.reason;
                    logger.error(`Failed to send to token ${token.substring(0, 20)}...:`, error);
                    if (error && (error.code === "messaging/invalid-registration-token" || error.code === "messaging/registration-token-not-registered")) {
                        const ownerId = tokenOwnerMap.get(token);
                        if (ownerId) {
                            logger.log(`Queuing stale token for removal: ${token.substring(0, 20)}... from user ${ownerId}`);
                            tokensToRemove.push(db.collection("users").doc(ownerId).update({
                                fcmTokens: admin.firestore.FieldValue.arrayRemove(token),
                            }));
                        }
                    }
                }
            });
            logger.log(`FCM send operation complete: ${successCount} successes, ${results.length - successCount} failures.`);
            if (tokensToRemove.length > 0) {
                await Promise.all(tokensToRemove);
                logger.log(`${tokensToRemove.length} stale tokens have been processed for removal.`);
            }
        }
        catch (error) {
            logger.error("A critical error occurred that was not caught by Promise.allSettled:", error);
        }
    }
});
//# sourceMappingURL=index.js.map