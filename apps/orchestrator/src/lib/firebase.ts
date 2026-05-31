import admin from 'firebase-admin';

let initialized = false;

export function getFirestore(): admin.firestore.Firestore {
  if (!initialized) {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
      ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
      : undefined;

    admin.initializeApp({
      credential: serviceAccount
        ? admin.credential.cert(serviceAccount)
        : admin.credential.applicationDefault(),
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
    initialized = true;
  }
  return admin.firestore();
}

export const db = {
  get firestore() {
    return getFirestore();
  },
  collection(name: string) {
    return getFirestore().collection(name);
  },
};
