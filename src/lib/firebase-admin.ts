import admin from 'firebase-admin';

// Initialize the Firebase Admin SDK.
// This is safe to run in the server-side environment of App Hosting.
// It checks if an app is already initialized to prevent errors.
if (!admin.apps.length) {
  admin.initializeApp();
}

// Export the initialized Firestore instance for use in server-side flows.
export const adminDb = admin.firestore();
