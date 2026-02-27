import * as admin from 'firebase-admin';

let adminDb: admin.firestore.Firestore;

export function getAdminDb() {
    if (!adminDb) {
        if (!admin.apps.length) {
            admin.initializeApp();
        }
        adminDb = admin.firestore();
    }
    return adminDb;
}
