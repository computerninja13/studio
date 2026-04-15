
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
    logger.log("sendAlertNotification triggered for alert ID:", event.params.alertId);
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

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

        const tokensToSend: string[] = [];
        const tokenOwnerMap = new Map<string, string>();
        const emailsToSend: string[] = [];

        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            const userId = userDoc.id;
            
            const isSubscribedToAlerts = user.subscriptions?.alerts === true;

            if (isSubscribedToAlerts) {
                // Check for push notifications
                const wantsPush = user.fcmTokens && Array.isArray(user.fcmTokens) && user.fcmTokens.length > 0;
                if (wantsPush) {
                    logger.log(`User ${userId} wants PUSH alerts. Adding tokens.`);
                    user.fcmTokens.forEach((token: string) => {
                        tokensToSend.push(token);
                        tokenOwnerMap.set(token, userId);
                    });
                }

                // Check for email notifications
                const wantsEmail = user.notifications?.emailNotifications === true;
                if (wantsEmail && user.email) {
                    logger.log(`User ${userId} wants EMAIL alerts. Adding email.`);
                    emailsToSend.push(user.email);
                }

            } else {
                 logger.log(`Skipping user ${userId}: Not subscribed to alerts.`);
            }
        });
        
        const appUrl = `https://${process.env.GCP_PROJECT || "studio-2619566836-c0e28"}.web.app`;

        // --- Step 1: Send Push Notifications ---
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
                logger.log(`FCM response: ${response.successCount} successes, ${response.failureCount} failures.`);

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
            } catch (error) {
                logger.error("Critical error sending multicast message:", error);
            }

        } else {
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
            } catch (error) {
                logger.error("Error sending alert emails:", error);
            }
        } else {
            logger.log("No users with email enabled for this alert.");
        }
    }
  });

// Helper function to check if a user is an admin
const isUserAdmin = async (uid: string | undefined): Promise<boolean> => {
    if (!uid) {
        return false;
    }
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        return userDoc.exists && userDoc.data()?.role === 'admin';
    } catch (error) {
        logger.error(`Error checking admin status for UID: ${uid}`, error);
        return false;
    }
};

export const deleteUser = onCall({ cors: true }, async (request) => {
    if (!request.auth || !(await isUserAdmin(request.auth.uid))) {
        logger.error('Permission denied for deleteUser call.', { auth: request.auth });
        throw new HttpsError('permission-denied', 'You must be an admin to perform this action.');
    }

    const uidToDelete = request.data.uid;
    if (!uidToDelete || typeof uidToDelete !== 'string') {
        throw new HttpsError('invalid-argument', 'The function must be called with a "uid" string argument.');
    }

    try {
        // Delete from Auth
        await admin.auth().deleteUser(uidToDelete);
        logger.log(`Successfully deleted auth record for user: ${uidToDelete}`);
        
        // Delete from Firestore 'users' collection
        const userDocRef = db.collection('users').doc(uidToDelete);
        await userDocRef.delete();
        logger.log(`Successfully deleted firestore record for user: ${uidToDelete}`);

        // Also attempt to delete from 'boardMembers' collection, in case they were a board member
        const boardMemberDocRef = db.collection('boardMembers').doc(uidToDelete);
        await boardMemberDocRef.delete();
        logger.log(`Attempted to delete from boardMembers for user: ${uidToDelete} (this is not an error if they were not on the board)`);

        return { success: true, message: `User ${uidToDelete} has been fully deleted.` };
    } catch (error: any) {
        logger.error(`Failed to delete user ${uidToDelete}`, error);
        
        // Handle case where auth user might already be deleted
        if (error.code === 'auth/user-not-found') {
            try {
                // Still try to clean up firestore docs
                await db.collection('users').doc(uidToDelete).delete();
                await db.collection('boardMembers').doc(uidToDelete).delete();
                logger.log(`Auth user not found for ${uidToDelete}, but cleaned up Firestore records.`);
                return { success: true, message: 'User already deleted from auth, cleaned up database records.' };
            } catch (cleanupError) {
                 logger.error(`Failed to cleanup firestore docs for already-deleted auth user ${uidToDelete}`, cleanupError);
                 throw new HttpsError('unknown', 'Failed to delete user. The user may be in an inconsistent state.');
            }
        }
        
        throw new HttpsError('unknown', error.message || 'An unknown error occurred while deleting the user.');
    }
});
    
