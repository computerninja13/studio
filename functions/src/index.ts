
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { Resend } from 'resend';

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();
const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Helper function to check if a user is an admin.
 */
const isUserAdmin = async (uid: string | undefined): Promise<boolean> => {
    if (!uid) return false;
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        return userDoc.exists && userDoc.data()?.role === 'admin';
    } catch (error) {
        logger.error(`Error checking admin status for UID: ${uid}`, error);
        return false;
    }
};

/**
 * Securely deletes a user from both Firebase Auth and Firestore.
 * If Auth user is not found, it continues to clean up Firestore.
 */
export const deleteUser = onCall({ cors: true }, async (request) => {
    if (!request.auth || !(await isUserAdmin(request.auth.uid))) {
        throw new HttpsError('permission-denied', 'You must be an admin to perform this action.');
    }

    const uidToDelete = request.data.uid;
    if (!uidToDelete || typeof uidToDelete !== 'string') {
        throw new HttpsError('invalid-argument', 'The function must be called with a "uid" string.');
    }

    try {
        logger.log(`Admin ${request.auth.uid} is deleting resident: ${uidToDelete}`);

        // 1. Delete from Firebase Authentication
        try {
            await admin.auth().deleteUser(uidToDelete);
            logger.log(`Deleted auth record for: ${uidToDelete}`);
        } catch (authError: any) {
            if (authError.code === 'auth/user-not-found') {
                logger.log(`Auth user ${uidToDelete} not found, skipping auth deletion and proceeding to database cleanup.`);
            } else {
                logger.error(`Auth deletion failed for ${uidToDelete}, but attempting Firestore cleanup:`, authError);
            }
        }
        
        // 2. Delete from collections
        const batch = db.batch();
        batch.delete(db.collection('users').doc(uidToDelete));
        batch.delete(db.collection('boardMembers').doc(uidToDelete));
        batch.delete(db.collection('manualMembers').doc(uidToDelete)); // Just in case it was a manual member
        await batch.commit();

        logger.log(`Successfully removed resident ${uidToDelete} from Firestore.`);
        return { success: true, message: `Resident ${uidToDelete} removed.` };
    } catch (error: any) {
        logger.error(`Failed to delete user ${uidToDelete}:`, error);
        throw new HttpsError('internal', error.message || 'An internal error occurred during deletion.');
    }
});

/**
 * Diagnostic tool to send a test push notification.
 */
export const sendTestPush = onCall({ cors: true }, async (request) => {
    const token = request.data.token;
    if (!token) {
        throw new HttpsError('invalid-argument', "The function must be called with a 'token' argument.");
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
    } catch (error: any) {
        logger.error("Error sending test message:", error);
        throw new HttpsError('unknown', error.message, { code: error.code });
    }
});

/**
 * Handles PUSH notifications when an alert is approved.
 */
export const sendAlertNotification = onDocumentUpdated("alerts/{alertId}", async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) return;
    
    if (beforeData.approved === false && afterData.approved === true) {
        const alertTitle = afterData.title;
        const alertDescription = afterData.description;
        const alertId = event.params.alertId;

        const usersSnapshot = await db.collection("users").where('approved', '==', true).get();
        
        if (usersSnapshot.empty) return;

        const tokensToSend: string[] = [];
        usersSnapshot.forEach((userDoc) => {
            const user = userDoc.data();
            if (user.subscriptions?.alerts !== false && Array.isArray(user.fcmTokens)) {
                user.fcmTokens.forEach((token: string) => tokensToSend.push(token));
            }
        });
        
        if (tokensToSend.length > 0) {
            const uniqueTokens = [...new Set(tokensToSend)];
            const message: admin.messaging.MulticastMessage = {
                tokens: uniqueTokens,
                data: {
                    title: `New Alert: ${alertTitle}`,
                    body: alertDescription,
                    link: `/alerts/${alertId}`,
                },
            };
            
            try {
                await messaging.sendEachForMulticast(message);
            } catch (error) {
                logger.error("Error sending push multicast:", error);
            }
        }
    }
});
