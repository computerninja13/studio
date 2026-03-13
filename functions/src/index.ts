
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

      // 1. Get all admin users who are subscribed to alerts for testing.
      // This allows admins to test notifications without sending to all residents.
      const usersSnapshot = await db.collection("users")
          .where("role", "==", "admin")
          .where("subscriptions.alerts", "==", true)
          .get();
        
      if (usersSnapshot.empty) {
        logger.log("No admin users subscribed to alerts were found.");
        return;
      }

      const tokenOwnerMap = new Map<string, string>(); // Map token to userId
      const allTokens: string[] = [];

      usersSnapshot.forEach((userDoc) => {
        const user = userDoc.data();
        if (user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0) {
          user.fcmTokens.forEach((token: string) => {
            allTokens.push(token);
            tokenOwnerMap.set(token, userDoc.id);
          });
        }
      });

      if (allTokens.length === 0) {
        logger.log("No push notification tokens found among admin users subscribed to alerts.");
        return;
      }
      
      const uniqueTokens = [...new Set(allTokens)];

      // 2. Construct the notification payload
      const projectId = process.env.GCP_PROJECT || "studio-2619566836-c0e28";
      const appUrl = `https://${projectId}.web.app`;

      const message: admin.messaging.MulticastMessage = {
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

      logger.log(`Sending notification to ${uniqueTokens.length} admin users for testing.`);

      // 3. Send the notification
      const response = await messaging.sendMulticast(message);
      
      // 4. Clean up invalid tokens
      const tokensToRemove: Promise<any>[] = [];
      response.responses.forEach((result, index) => {
        if (!result.success) {
            const error = result.error;
            if (error) {
                logger.error(
                    "Failure sending notification to",
                    uniqueTokens[index],
                    error
                );
                // Check for specific error codes indicating an invalid or unregistered token
                if (
                    error.code === "messaging/invalid-registration-token" ||
                    error.code === "messaging/registration-token-not-registered"
                ) {
                    const staleToken = uniqueTokens[index];
                    const userId = tokenOwnerMap.get(staleToken);
                    if (userId) {
                    const userRef = db.collection("users").doc(userId);
                    // Add the update operation to a list of promises to run in parallel
                    tokensToRemove.push(
                        userRef.update({
                        fcmTokens: admin.firestore.FieldValue.arrayRemove(staleToken),
                        })
                    );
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

