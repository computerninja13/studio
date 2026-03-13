'use client';

import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { type FirebaseServicesAndUser } from './provider';

/**
 * Requests permission for push notifications and saves the token.
 * @param firebaseApp The initialized Firebase App instance.
 * @param firestore The initialized Firestore instance.
 * @param user The currently authenticated user object.
 * @returns {Promise<boolean>} A promise that resolves to true if permission was granted and the token was saved, and false otherwise.
 */
export async function enablePushNotifications(
  firebaseApp: FirebaseServicesAndUser['firebaseApp'],
  firestore: FirebaseServicesAndUser['firestore'],
  user: FirebaseServicesAndUser['user'],
): Promise<boolean> {
  if (!user) {
    throw new Error("User not authenticated.");
  }
  
  const supported = await isSupported();
  if (!supported) {
    throw new Error("Push notifications are not supported in this browser.");
  }

  let currentPermission = Notification.permission;

  if (currentPermission === 'default') {
    currentPermission = await Notification.requestPermission();
  }

  if (currentPermission !== 'granted') {
    console.log("Push notification permission was not granted. Current state:", currentPermission);
    return false;
  }

  const messaging = getMessaging(firebaseApp);
  
  const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
  if (!VAPID_KEY) {
      console.error("VAPID key is not set. You must generate a key in Firebase Console (Project settings > Cloud Messaging > Web configuration) and add it to your .env file as NEXT_PUBLIC_VAPID_KEY.");
      throw new Error("Push notification setup is incomplete on the server.");
  }

  try {
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY
    });

    if (token) {
      const userDocRef = doc(firestore, 'users', user.id);
      // Add the new token to the user's document without removing old ones.
      await updateDoc(userDocRef, {
        fcmTokens: arrayUnion(token)
      });
      return true;
    } else {
      // This can happen if there is an issue with the service worker registration.
      console.error('Could not get push token. This can happen if permission is denied, or service worker is not registered correctly.');
      return false;
    }
  } catch (err) {
    console.error('An error occurred while retrieving token. ', err);
    return false;
  }
}

/**
 * Removes a push notification token from the user's profile.
 * @param firebaseApp The initialized Firebase App instance.
 * @param firestore The initialized Firestore instance.
 * @param user The currently authenticated user object.
 */
export async function disablePushNotifications(
  firebaseApp: FirebaseServicesAndUser['firebaseApp'],
  firestore: FirebaseServicesAndUser['firestore'],
  user: FirebaseServicesAndUser['user'],
) {
    if (!user) {
        throw new Error("User not authenticated.");
    }
    const supported = await isSupported();
    if (!supported) return; // Nothing to do

    const messaging = getMessaging(firebaseApp);
    const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
    if (!VAPID_KEY) return; // Can't get token to remove it

    try {
        const token = await getToken(messaging, { vapidKey: VAPID_KEY });
        if (token) {
            const userDocRef = doc(firestore, 'users', user.id);
            await updateDoc(userDocRef, {
                fcmTokens: arrayRemove(token)
            });
        }
    } catch (error) {
        console.error("Could not retrieve token to disable notifications. It may have already been invalidated.", error);
        // We can ignore this error, as the token is likely already gone.
    }
}
