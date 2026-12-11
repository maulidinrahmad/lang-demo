import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBIVbwp1xjO8-Ubii7osUrfu8FrsYOKY5c",
  authDomain: "tringlis-app.firebaseapp.com",
  projectId: "tringlis-app",
  storageBucket: "tringlis-app.firebasestorage.app",
  messagingSenderId: "471973303047",
  appId: "1:471973303047:web:14c4bd20ddd4038db1eba2",
  measurementId: "G-GMBYM5GS2Q"
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

const app = isFirebaseConfigured
  ? getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;