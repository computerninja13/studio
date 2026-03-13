
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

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
        // In production, this where clause would be removed.
        const usersSnapshot = await db.collection("users")
            .where("role", "==", "admin")
            .get();
        
        if (usersSnapshot.empty) {
            logger.log("No admin users found.");
            return;
        }

        const tokensToSend: string[] = [];
        const tokenOwnerMap = new Map<string, string>(); // Map token to userId for cleanup

        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            const userId = userDoc.id;

            logger.log(`Processing user ${userId} (${user.email}).`);

            // 1. Check if user is subscribed to alerts topic
            if (user.subscriptions?.alerts !== true) {
                logger.log(`-> Skipping user ${userId}: Not subscribed to alerts.`);
                return; // continue to next user
            }
            logger.log(`-> User ${userId} is subscribed to alerts.`);

            // 2. Check for Push Notification channel tokens
            if (!user.fcmTokens || !Array.isArray(user.fcmTokens) || user.fcmTokens.length === 0) {
                 logger.log(`-> Skipping user ${userId}: No push tokens found.`);
                 return; // continue to next user
            }
            
            logger.log(`-> Found ${user.fcmTokens.length} push tokens for user ${userId}. Adding to send list.`);
            user.fcmTokens.forEach((token: string) => {
                tokensToSend.push(token);
                tokenOwnerMap.set(token, userId);
            });
        });

        if (tokensToSend.length === 0) {
            logger.log("Finished processing. No tokens to send.");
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
