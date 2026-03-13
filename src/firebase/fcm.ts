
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
 * @returns {Promise<boolean>} A promise that resolves to true if permission was granted and the token was saved.
 * @throws Will throw an error if permission is denied, blocked, or if a subscription fails.
 */
export async function enablePushNotifications(
  firebaseApp: FirebaseApp,
  firestore: Firestore,
  user: User,
): Promise<boolean> {
  if (!user) {
    console.error("[PUSH NOTIFICATION ERROR] User not authenticated.");
    throw new Error("User not authenticated.");
  }

  const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
  if (!VAPID_KEY) {
      console.error("[PUSH NOTIFICATION ERROR] `NEXT_PUBLIC_VAPID_KEY` is not set in your environment variables. Push notifications cannot be enabled. Please generate a VAPID key in your Firebase project settings (Cloud Messaging tab) and add it to your `.env.local` file.");
      throw new Error("VAPID key is not configured.");
  }
  
  const supported = await isSupported();
  if (!supported) {
    console.error("[PUSH NOTIFICATION ERROR] Push notifications are not supported in this browser.");
    throw new Error("Push notifications are not supported in this browser.");
  }

  try {
    const messaging = getMessaging(firebaseApp);
    const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });

    if (currentToken) {
      const userDocRef = doc(firestore, 'users', user.id);
      await updateDoc(userDocRef, {
        fcmTokens: arrayUnion(currentToken)
      });
      return true;
    } else {
      // This case occurs if the user closes the permission prompt without making a choice.
      // The browser API itself doesn't distinguish this from 'denied' easily,
      // so we'll treat it as a failure to get a token.
      console.log('[PUSH NOTIFICATION INFO] No registration token available. Permission was not granted.');
      throw new Error("Permission not granted.");
    }
  } catch (err: any) {
    // Log the original error and then re-throw it for the caller to handle.
    console.error('[PUSH NOTIFICATION ERROR] An error occurred while retrieving token.', err);
    throw err;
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

    