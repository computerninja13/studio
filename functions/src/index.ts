

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

export const sendTestPush = onCall(async (request) => {
    // Ensure the user is an admin before proceeding (security measure)
    // Note: In a real app, you'd check this using custom claims or a database lookup.
    // For this test, we are assuming the UI layer is already admin-gated.
    const token = request.data.token;
    if (!token) {
        logger.error("No token provided in the request.");
        throw new HttpsError("invalid-argument", "The function must be called with a 'token' argument.");
    }

    logger.log(`Received request to send test push to token: ${token}`);

    const message = {
        token: token,
        notification: {
            title: "Test Notification",
            body: "This is a test push notification from the Firebase console.",
        },
        webpush: {
            notification: { icon: "/logo.svg" },
        },
    };

    try {
        const response = await messaging.send(message);
        logger.log("Successfully sent test message:", response);
        return { success: true, response };
    } catch (error: any) {
        logger.error("Error sending test message:", error);
        // Throwing an HttpsError will send a structured error back to the client.
        // Ensure the details are serializable.
        throw new HttpsError("unknown", error.message || "Failed to send push notification.", {
             originalCode: error.code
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

        // For testing, we are only targeting admins.
        logger.log("Alert approved, preparing test notification for admin users...");
        // Fetch ALL users to debug potential query issues. This is inefficient but good for testing.
        const usersSnapshot = await db.collection("users").get();
        
        if (usersSnapshot.empty) {
            logger.log("No users found in the database at all.");
            return;
        }

        const tokensToSend: string[] = [];
        const tokenOwnerMap = new Map<string, string>(); // Map token to userId for cleanup

        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            const userId = userDoc.id;

            // Filter for admins in the code instead of the query
            if (user.role === 'admin') {
                logger.log(`Processing admin user ${userId} (${user.email}).`);
                logger.log('Full admin user data:', JSON.stringify(user, null, 2));


                // Check for FCM tokens
                if (user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0) {
                    logger.log(`-> Found ${user.fcmTokens.length} push tokens for admin user ${userId}:`, user.fcmTokens);
                    user.fcmTokens.forEach((token: string) => {
                        tokensToSend.push(token);
                        tokenOwnerMap.set(token, userId);
                    });
                } else {
                    logger.log(`-> Skipping admin user ${userId}: No fcmTokens field or field is empty.`);
                }
            }
        });

        if (tokensToSend.length === 0) {
            logger.log("Finished processing. No tokens to send to any admins.");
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
        logger.log(`Sending push notification to ${uniqueTokens.length} unique admin tokens.`);
        
        const response = await messaging.sendMulticast(message);
        
        logger.log(`FCM response received with ${response.successCount} successes and ${response.failureCount} failures.`);

        // Clean up invalid tokens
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
        }
    }
  });



