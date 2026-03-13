'use client';

import { getMessaging, getToken, isSupported, deleteToken } from 'firebase/messaging';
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
    console.error("User not authenticated.");
    return false;
  }
  
  const supported = await isSupported();
  if (!supported) {
    console.error("Push notifications are not supported in this browser.");
    return false;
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
      return false;
  }

  try {
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY
    });

    if (token) {
      const userDocRef = doc(firestore, 'users', user.id);
      await updateDoc(userDocRef, {
        fcmTokens: arrayUnion(token)
      });
      return true;
    } else {
      console.error('Could not get push token. This can happen if permission is denied, or service worker is not registered correctly.');
      return false;
    }
  } catch (err) {
    console.error('An error occurred while enabling push notifications. ', err);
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
  firebaseApp: FirebaseServicesAndUser['firebaseApp'],
  firestore: FirebaseServicesAndUser['firestore'],
  user: FirebaseServicesAndUser['user'],
): Promise<boolean> {
    if (!user) {
        console.error("User not authenticated.");
        return false;
    }
    
    const supported = await isSupported();
    if (!supported) return true; // Nothing to do

    const messaging = getMessaging(firebaseApp);
    
    try {
        const currentToken = await getToken(messaging, { vapidKey: process.env.NEXT_PUBLIC_VAPID_KEY });
        if (currentToken) {
            const userDocRef = doc(firestore, 'users', user.id);
            // Remove the token from Firestore
            await updateDoc(userDocRef, {
                fcmTokens: arrayRemove(currentToken)
            });
            // Delete the token itself to invalidate it
            await deleteToken(messaging);
        }
        return true;
    } catch (error) {
        console.error("Could not disable notifications.", error);
        return false;
    }
}
