import type { FirebaseApp } from "firebase/app";
import type { Auth, GoogleAuthProvider } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

const firebaseConfig = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "appassets-studio",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:523551846634:web:c0abef607a5d8694ee2793",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "appassets-studio.firebasestorage.app",
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBm91WFynsiWMVknIJTMkcnbb90J9RZ4ZU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "appassets-studio.firebaseapp.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "523551846634",
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export interface FirebaseRuntime {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
  authMod: typeof import("firebase/auth");
  firestoreMod: typeof import("firebase/firestore");
}

let runtimePromise: Promise<FirebaseRuntime | null> | null = null;

export function getFirebaseRuntime(): Promise<FirebaseRuntime | null> {
  if (!isFirebaseConfigured) return Promise.resolve(null);
  if (runtimePromise) return runtimePromise;

  runtimePromise = (async () => {
    const [appMod, authMod, firestoreMod] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
      import("firebase/firestore"),
    ]);
    const app =
      appMod.getApps().length > 0 ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    const db = firestoreMod.getFirestore(app);
    const googleProvider = new authMod.GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });
    return { app, auth, db, googleProvider, authMod, firestoreMod };
  })();

  return runtimePromise;
}
