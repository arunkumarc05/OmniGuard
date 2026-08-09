/**
 * Firebase Admin SDK Configuration
 * 
 * Initializes the Firebase Admin SDK with service account credentials
 * for server-side operations: Auth verification, Firestore access,
 * Storage management, and Cloud Messaging.
 */

import * as admin from 'firebase-admin';

let firebaseApp: admin.app.App;

export function initializeFirebase(): void {
  if (admin.apps.length > 0) {
    firebaseApp = admin.apps[0]!;
    return;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.warn('⚠️  Firebase credentials not fully configured. Using mock mode.');
    // Initialize with minimal config for development
    firebaseApp = admin.initializeApp({
      projectId: projectId || 'omniguard-dev',
    });
    return;
  }

  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
    console.log('✅ Firebase Admin SDK initialized successfully');
  } catch (error) {
    console.warn('⚠️ Firebase Admin credential parsing error. Using mock mode:', (error as Error).message);
    firebaseApp = admin.initializeApp({
      projectId: projectId || 'omniguard-dev',
    });
  }
}

// Export Firebase services
export const getFirestore = () => admin.firestore();
export const getAuth = () => admin.auth();
export const getStorage = () => admin.storage();
export const getMessaging = () => admin.messaging();
export { admin };
