
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { Resend } from 'resend';

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();
const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';


export const sendTestPush = onCall({ cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        logger.error("No token provided in the request.");
        throw new HttpsError('invalid-argument', "The function must be called with a 'token' argument.");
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
    } catch (error: any) {
        logger.error("Error sending test message:", error);
        throw new HttpsError('unknown', error.message, { code: error.code });
    }
});


export const sendAlertNotification = onDocumentUpdated("alerts/{alertId}", async (event) => {
    logger.log("sendAlertNotification (Push Only) triggered for alert ID:", event.params.alertId);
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
        const alertId = event.params.alertId;

        logger.log(`Alert "${alertTitle}" approved. Querying for users for PUSH notifications.`);
        
        const usersSnapshot = await db.collection("users")
            .where('approved', '==', true)
            .get();
        
        if (usersSnapshot.empty) {
            logger.log("No approved users found to send push notifications to.");
            return;
        }

        const tokensToSend: string[] = [];
        const tokenOwnerMap = new Map<string, string>();

        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            const userId = userDoc.id;
            
            const hasPushTokens = user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0;
            if (hasPushTokens) {
                logger.log(`User ${userId} has PUSH tokens. Adding them.`);
                user.fcmTokens.forEach((token: string) => {
                    tokensToSend.push(token);
                    tokenOwnerMap.set(token, userId);
                });
            }
        });
        
        // --- Send Push Notifications ---
        if (tokensToSend.length > 0) {
            const uniqueTokens = [...new Set(tokensToSend)];
            logger.log(`Attempting to send push notification to ${uniqueTokens.length} unique tokens.`);

            const message: admin.messaging.MulticastMessage = {
                tokens: uniqueTokens,
                data: {
                    title: `New Alert: ${alertTitle}`,
                    body: alertDescription,
                    link: `/alerts/${alertId}`,
                },
            };
            
            try {
                const response = await messaging.sendEachForMulticast(message);
                logger.log(`Push notification response: ${response.successCount} successes, ${response.failureCount} failures.`);

                if (response.failureCount > 0) {
                    const tokensToRemove: Promise<any>[] = [];
                    response.responses.forEach((result, index) => {
                        if (!result.success) {
                            const error = result.error;
                            logger.error(`Failed to send push to token ${uniqueTokens[index]}:`, error);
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
                    logger.log(`${tokensToRemove.length} stale push tokens processed for removal.`);
                }
            } catch (error) {
                logger.error("Critical error sending push multicast message:", error);
            }

        } else {
            logger.log("No users with push tokens found for this alert.");
        }
    }
  });
    

export const requestPasswordReset = onCall({ cors: true }, async (request) => {
    const email = request.data.email;
    if (!email) {
        logger.error("No email provided for password reset.");
        throw new HttpsError('invalid-argument', "The function must be called with an 'email' argument.");
    }

    const appUrl = `https://${process.env.GCP_PROJECT || "studio-2619566836-c0e28"}.web.app`;

    const actionCodeSettings = {
        url: `${appUrl}/reset-password`,
        handleCodeInApp: true,
    };

    try {
        // Check if user exists. This helps prevent unnecessary emails, but we won't throw an error.
        await admin.auth().getUserByEmail(email);
        
        const link = await admin.auth().generatePasswordResetLink(email, actionCodeSettings);

        await resend.emails.send({
            from: `Silver Lake Portal <${fromEmail}>`,
            to: email,
            subject: 'Reset Your Silver Lake Portal Password',
            html: `
                <h1>Reset Your Password</h1>
                <p>We received a request to reset the password for your account.</p>
                <p>Click the link below to set a new password:</p>
                <br/>
                <a href="${link}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
                <br/><br/>
                <p>If you did not request a password reset, you can safely ignore this email.</p>
            `
        });

        logger.log(`Successfully sent password reset email to ${email}`);
        return { success: true };

    } catch (error: any) {
        if (error.code === 'auth/user-not-found') {
            // IMPORTANT: Do not throw an error if the user is not found.
            // This prevents email enumeration attacks. Simply log and return success.
            logger.log(`Password reset requested for non-existent user: ${email}. Responding with success to obscure user existence.`);
            return { success: true };
        }
        logger.error("Error generating or sending password reset email:", error);
        // For any other errors, throw a generic error to the client.
        throw new HttpsError('unknown', "An unexpected error occurred. Please try again.");
    }
});
