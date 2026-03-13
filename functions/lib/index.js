"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAlertNotification = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
exports.sendAlertNotification = (0, firestore_1.onDocumentUpdated)("alerts/{alertId}", async (event) => {
    var _a, _b;
    const beforeData = (_a = event.data) === null || _a === void 0 ? void 0 : _a.before.data();
    const afterData = (_b = event.data) === null || _b === void 0 ? void 0 : _b.after.data();
    if (!beforeData || !afterData) {
        logger.log("Event data is missing, exiting function.");
        return;
    }
    // Check if the alert was just approved
    if (beforeData.approved === false && afterData.approved === true) {
        const alertTitle = afterData.title;
        const alertDescription = afterData.description;
        // 1. Get all ADMIN users and their tokens for testing
        const usersSnapshot = await db.collection("users").where("role", "==", "admin").get();
        if (usersSnapshot.empty) {
            logger.log("No admin users found to send notifications to.");
            return;
        }
        const tokenOwnerMap = new Map(); // Map token to userId
        const allTokens = [];
        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            if (user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0) {
                user.fcmTokens.forEach((token) => {
                    allTokens.push(token);
                    tokenOwnerMap.set(token, userDoc.id);
                });
            }
        });
        if (allTokens.length === 0) {
            logger.log("No push notification tokens found among admin users.");
            return;
        }
        const uniqueTokens = [...new Set(allTokens)];
        // 2. Construct the notification payload
        const projectId = process.env.GCP_PROJECT || "studio-2619566836-c0e28";
        const appUrl = `https://${projectId}.web.app`;
        const message = {
            tokens: uniqueTokens,
            notification: {
                title: `New Alert: ${alertTitle}`,
                body: alertDescription,
            },
            webpush: {
                notification: {
                    icon: "/logo.svg",
                },
                fcmOptions: {
                    link: `${appUrl}/alerts`,
                },
            },
        };
        logger.log(`Sending notification to ${uniqueTokens.length} admin tokens.`);
        // 3. Send the notification
        const response = await messaging.sendMulticast(message);
        // 4. Clean up invalid tokens
        const tokensToRemove = [];
        response.responses.forEach((result, index) => {
            if (!result.success) {
                const error = result.error;
                if (error) {
                    logger.error("Failure sending notification to", uniqueTokens[index], error);
                    // Check for specific error codes indicating an invalid or unregistered token
                    if (error.code === "messaging/invalid-registration-token" ||
                        error.code === "messaging/registration-token-not-registered") {
                        const staleToken = uniqueTokens[index];
                        const userId = tokenOwnerMap.get(staleToken);
                        if (userId) {
                            const userRef = db.collection("users").doc(userId);
                            // Add the update operation to a list of promises to run in parallel
                            tokensToRemove.push(userRef.update({
                                fcmTokens: admin.firestore.FieldValue.arrayRemove(staleToken),
                            }));
                            logger.log(`Queued stale token for removal: ${staleToken} from user ${userId}`);
                        }
                    }
                }
            }
        });
        // Execute all token removal updates in parallel
        await Promise.all(tokensToRemove);
    }
});
//# sourceMappingURL=index.js.map