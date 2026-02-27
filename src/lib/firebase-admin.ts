import * as admin from 'firebase-admin';

// When running in a Google Cloud environment like App Hosting,
// the Admin SDK can automatically discover the service account credentials.
// No explicit configuration is needed.
if (!admin.apps.length) {
    admin.initializeApp();
}

export const adminDb = admin.firestore();
