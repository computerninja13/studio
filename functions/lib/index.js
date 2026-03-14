
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAlertNotification = exports.sendTestPush = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const resend_1 = require("resend");
admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
exports.sendTestPush = (0, https_1.onCall)({ cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        logger.error("No token provided in the request.");
        throw new https_1.HttpsError('invalid-argument', "The function must be called with a 'token' argument.");
    }
    logger.log(`Received request to send test push to token: ${token}`);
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
        logger.log("Successfully sent test message:", response);
        return { success: true, response: response };
    }
    catch (error) {
        logger.error("Error sending test message:", error);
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
        const alertId = event.params.alertId;
        logger.log(`Alert "${alertTitle}" approved. Querying for subscribed users.`);
        const usersSnapshot = await db.collection("users")
            .where('approved', '==', true)
            .get();
        if (usersSnapshot.empty) {
            logger.log("No approved users found to send notifications to.");
            return;
        }
        const tokensToSend = [];
        const tokenOwnerMap = new Map();
        const emailsToSend = [];
        usersSnapshot.forEach((userDoc) => {
            var _c, _d;
            const user = userDoc.data();
            const userId = userDoc.id;
            const isSubscribedToAlerts = ((_c = user.subscriptions) === null || _c === void 0 ? void 0 : _c.alerts) === true;
            if (isSubscribedToAlerts) {
                // Check for push notifications
                const wantsPush = user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0;
                if (wantsPush) {
                    logger.log(`User ${userId} wants PUSH alerts. Adding tokens.`);
                    user.fcmTokens.forEach((token) => {
                        tokensToSend.push(token);
                        tokenOwnerMap.set(token, userId);
                    });
                }
                // Check for email notifications
                const wantsEmail = ((_d = user.notifications) === null || _d === void 0 ? void 0 : _d.emailNotifications) === true;
                if (wantsEmail && user.email) {
                    logger.log(`User ${userId} wants EMAIL alerts. Adding email.`);
                    emailsToSend.push(user.email);
                }
            }
            else {
                logger.log(`Skipping user ${userId}: Not subscribed to alerts.`);
            }
        });
        const appUrl = `https://${process.env.GCP_PROJECT || "studio-2619566836-c0e28"}.web.app`;
        // --- Step 1: Send Push Notifications ---
        if (tokensToSend.length > 0) {
            const uniqueTokens = [...new Set(tokensToSend)];
            logger.log(`Attempting to send push notification to ${uniqueTokens.length} unique tokens.`);
            const message = {
                tokens: uniqueTokens,
                data: {
                    title: `New Alert: ${alertTitle}`,
                    body: alertDescription,
                    link: `/alerts/${alertId}`,
                },
            };
            try {
                const response = await messaging.sendEachForMulticast(message);
                logger.log(`FCM response: ${response.successCount} successes, ${response.failureCount} failures.`);
                if (response.failureCount > 0) {
                    const tokensToRemove = [];
                    response.responses.forEach((result, index) => {
                        if (!result.success) {
                            const error = result.error;
                            logger.error(`Failed to send to token ${uniqueTokens[index]}:`, error);
                            if (error && (error.code === "messaging/invalid-registration-token" || error.code === "messaging/registration-token-not-registered")) {
                                const staleToken = uniqueTokens[index];
                                const ownerId = tokenOwnerMap.get(staleToken);
                                if (ownerId) {
                                    tokensToRemove.push(db.collection("users").doc(ownerId).update({
                                        fcmTokens: admin.firestore.FieldValue.arrayRemove(staleToken),
                                    }));
                                }
                            }
                        }
                    });
                    await Promise.all(tokensToRemove);
                    logger.log(`${tokensToRemove.length} stale tokens processed for removal.`);
                }
            }
            catch (error) {
                logger.error("Critical error sending multicast message:", error);
            }
        }
        else {
            logger.log("No users with push tokens found for this alert.");
        }
        // --- Step 2: Send Email Notifications ---
        if (emailsToSend.length > 0) {
            logger.log(`Attempting to send email notification to ${emailsToSend.length} subscribed users.`);
            try {
                await resend.emails.send({
                    from: `Silver Lake Portal <${fromEmail}>`,
                    to: fromEmail,
                    bcc: emailsToSend,
                    subject: `New Alert: ${alertTitle}`,
                    html: `
                        <h1>A new neighborhood alert has been published.</h1>
                        <p><strong>${alertTitle}</strong></p>
                        <p>${alertDescription}</p>
                        <br/>
                        <a href="${appUrl}/alerts/${alertId}">View the alert</a>
                    `
                });
                logger.log("Successfully sent alert emails.");
            }
            catch (error) {
                logger.error("Error sending alert emails:", error);
            }
        }
        else {
            logger.log("No users with email enabled for this alert.");
        }
    }
});
//# sourceMappingURL=index.js.map
