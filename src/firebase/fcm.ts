
'use client';

import { getMessaging, getToken, isSupported, deleteToken } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { type FirebaseApp } from 'firebase/app';
import { type Firestore } from 'firebase/firestore';
import { type User } from '@/context/user-context';

/**
 * Requests permission for push notifications and saves the token.
 * This function uses the Firebase SDK's `getToken` method, which will automatically
 * prompt the user for permission if the current state is 'default'.
 * @param firebaseApp The initialized Firebase App instance.
 * @param firestore The initialized Firestore instance.
 * @param user The currently authenticated user object.
 * @returns {Promise<boolean>} A promise that resolves to true if permission was granted and the token was saved, and false otherwise.
 */
export async function enablePushNotifications(
  firebaseApp: FirebaseApp,
  firestore: Firestore,
  user: User,
): Promise<boolean> {
  console.log("[Diag] enablePushNotifications: Function started.");
  if (!user) {
    console.error("[Diag] enablePushNotifications: User not authenticated.");
    return false;
  }
  
  const supported = await isSupported();
  console.log(`[Diag] enablePushNotifications: isSupported() returned ${supported}.`);
  if (!supported) {
    console.error("[Diag] enablePushNotifications: Push notifications are not supported in this browser.");
    return false;
  }

  const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
  console.log(`[Diag] enablePushNotifications: VAPID key is ${VAPID_KEY ? "found" : "NOT FOUND"}.`);
  if (!VAPID_KEY) {
      console.error("[Diag] enablePushNotifications: VAPID key is not set. You must generate a key in Firebase Console and add it to your .env.local file as NEXT_PUBLIC_VAPID_KEY.");
      return false;
  }

  try {
    const messaging = getMessaging(firebaseApp);
    console.log("[Diag] enablePushNotifications: Calling getToken()...");
    const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

    if (currentToken) {
      console.log(`[Diag] enablePushNotifications: getToken() succeeded. Token: ${currentToken}`);
      const userDocRef = doc(firestore, 'users', user.id);
      console.log("[Diag] enablePushNotifications: Saving token to user profile...");
      await updateDoc(userDocRef, {
        fcmTokens: arrayUnion(currentToken)
      });
      console.log("[Diag] enablePushNotifications: Token saved successfully.");
      return true;
    } else {
      // This can happen if the user dismisses the permission prompt.
      console.log('[Diag] enablePushNotifications: No registration token available. Permission was not granted.');
      return false;
    }
  } catch (err: any) {
    // This is an expected error when the user has explicitly blocked notifications.
    console.error('[Diag] enablePushNotifications: An error occurred in getToken() or saving the token.', err);
    if (err.code === 'messaging/permission-blocked') {
        console.log('[Diag] enablePushNotifications: Push notification permission was explicitly denied by the user.');
    } else {
        // Log other, unexpected errors.
        console.error('[Diag] enablePushNotifications: An unexpected error occurred while retrieving token. ', err);
    }
    return false;
  }
}

/**
 * Removes a push notification token from the user's profile and invalidates the token.
 * @param firebaseApp The initialized Firebase App instance.
 * @param firestore The initialized Firestore instance.
 * @param user The currently authenticated user object.
 */
export async function disablePushNotifications(
  firebaseApp: FirebaseApp,
  firestore: Firestore,
  user: User,
): Promise<boolean> {
    if (!user) {
        console.error("User not authenticated.");
        return false;
    }
    
    const supported = await isSupported();
    if (!supported) return true; // Nothing to do if not supported.

    try {
        const messaging = getMessaging(firebaseApp);
        // We need to get the token to know what to remove from the database.
        const currentToken = await getToken(messaging).catch(() => null);
        
        if (currentToken) {
            // Invalidate the token with FCM so it can't be used anymore.
            await deleteToken(messaging);

            // Remove the token from the user's document in Firestore.
            const userDocRef = doc(firestore, 'users', user.id);
            await updateDoc(userDocRef, {
                fcmTokens: arrayRemove(currentToken)
            });
        }
        return true;
    } catch (error) {
        console.error("Could not disable notifications.", error);
        return false;
    }
}
