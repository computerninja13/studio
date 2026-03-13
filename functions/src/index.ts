
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

export const sendTestPush = onRequest(async (request, response) => {
    // Manually set CORS headers to allow requests from any origin.
    response.set('Access-Control-Allow-Origin', '*');

    if (request.method === 'OPTIONS') {
        // This is a preflight request. Respond with the required headers.
        response.set('Access-Control-Allow-Methods', 'POST');
        response.set('Access-Control-Allow-Headers', 'Content-Type');
        response.status(204).send('');
        return;
    }

    if (request.method !== 'POST') {
        response.status(405).json({ error: { message: 'Method Not Allowed' }});
        return;
    }
    
    // The client SDK wraps data in a 'data' object.
    const token = request.body.data?.token;

    if (!token) {
        logger.error("No token provided in the request body.");
        response.status(400).json({
            error: {
                status: "INVALID_ARGUMENT",
                message: "The function must be called with a 'token' argument in the request body.",
            }
        });
        return;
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
        const fcmResponse = await messaging.send(message);
        logger.log("Successfully sent test message:", fcmResponse);
        response.status(200).json({ data: { success: true, response: fcmResponse } });
    } catch (error: any) {
        logger.error("Error sending test message:", error);
        // The error from the FCM admin SDK is descriptive.
        // We return it to the client for a more specific toast message.
        response.status(500).json({
            error: {
                status: "INTERNAL",
                message: error.message,
                details: { code: error.code }
            }
        });
    }
});


export const sendAlertNotification = onDocumentUpdated("alerts/{alertId}", async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) {
        logger.log("Event data is missing, exiting function.");
        return;
    }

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

        const tokensToSend: string[] = [];
        const tokenOwnerMap = new Map<string, string>(); // Map token to userId for cleanup

        // 2. Filter users in code
        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            const userId = userDoc.id;

            const isSubscribedToAlerts = user.subscriptions?.alerts === true;
            const hasPushTokens = user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0;

            if (isSubscribedToAlerts && hasPushTokens) {
                logger.log(`-> User ${userId} is subscribed and has tokens. Adding to send list.`);
                user.fcmTokens.forEach((token: string) => {
                    tokensToSend.push(token);
                    tokenOwnerMap.set(token, userId);
                });
            } else {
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
        
        const message: admin.messaging.MulticastMessage = {
            tokens: uniqueTokens,
            notification: {
                title: `New Alert: ${alertTitle}`,
                body: alertDescription,
            },
            webpush: {
                notification: { icon: "/logo.svg" },
                fcmOptions: { link: `${appUrl}/alerts` },
            },
        };
        
        logger.log(`Attempting to send push notification to ${uniqueTokens.length} unique tokens.`);

        try {
            const response = await messaging.sendMulticast(message);
            
            logger.log(`FCM response received: ${response.successCount} successes, ${response.failureCount} failures.`);

            if (response.failureCount > 0) {
                const tokensToRemove: Promise<any>[] = [];
                response.responses.forEach((result, index) => {
                    if (!result.success) {
                        const error = result.error;
                        logger.error(`Failed to send to token ${uniqueTokens[index]}:`, error);
                        if (error && (error.code === "messaging/invalid-registration-token" || error.code === "messaging/registration-token-not-registered")) {
                            const staleToken = uniqueTokens[index];
                            const ownerId = tokenOwnerMap.get(staleToken);
                            if (ownerId) {
                                logger.log(`Queuing stale token for removal: ${staleToken} from user ${ownerId}`);
                                tokensToRemove.push(
                                    db.collection("users").doc(ownerId).update({
                                        fcmTokens: admin.firestore.FieldValue.arrayRemove(staleToken),
                                    })
                                );
                            }
                        }
                    }
                });
                await Promise.all(tokensToRemove);
                logger.log(`${tokensToRemove.length} stale tokens have been processed for removal.`);
            }
        } catch (error) {
            logger.error("A critical error occurred while trying to send multicast message:", error);
        }
    }
  });
