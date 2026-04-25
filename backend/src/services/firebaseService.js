import admin from "firebase-admin";
import { env } from "../config/env.js";

let firebaseApp = null;

export function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    return null;
  }

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
    })
  });

  return firebaseApp;
}

export async function sendPushNotification(tokens, payload) {
  const app = getFirebaseApp();
  if (!app || !tokens?.length) return { sent: 0, mocked: true };

  const response = await admin.messaging().sendEachForMulticast({
    tokens,
    notification: payload.notification,
    data: payload.data
  });

  return { sent: response.successCount, failed: response.failureCount };
}

export async function verifyGoogleIdToken(idToken) {
  const app = getFirebaseApp();
  if (!app) {
    return {
      googleId: `mock-google-${idToken.slice(0, 10)}`,
      email: `google-${idToken.slice(0, 6)}@example.com`,
      name: "Google User"
    };
  }
  const decoded = await admin.auth().verifyIdToken(idToken);
  return {
    googleId: decoded.uid,
    email: decoded.email,
    name: decoded.name || decoded.email?.split("@")[0]
  };
}

export async function startPhoneOtp(phone) {
  return {
    phone,
    verificationId: `mock-${Date.now()}`,
    devOtp: "123456"
  };
}

export async function verifyPhoneOtp(phone, otp) {
  return otp === "123456" ? { phone, verified: true } : { phone, verified: false };
}
