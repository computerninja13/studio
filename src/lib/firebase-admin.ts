
import * as admin from 'firebase-admin';

// These values are automatically populated by the App Hosting environment
const serviceAccount = process.env.FIREBASE_CONFIG && JSON.parse(process.env.FIREBASE_CONFIG);

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

export const adminDb = admin.firestore();
