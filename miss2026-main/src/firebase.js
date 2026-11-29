import { initializeApp } from "firebase/app";
import {testPlayerAppName,isAdminSession,sessionAppName} from "./testPlayerSession.mjs";
import { getDatabase } from "firebase/database";
import { initializeAuth, browserLocalPersistence, browserSessionPersistence, browserPopupRedirectResolver } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD14OqrBD-hEGyNQNOoSar_xTiwpWzlr8Y",
  authDomain: "miss2027.firebaseapp.com",
  databaseURL: "https://miss2027-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "miss2027",
  storageBucket: "miss2027.firebasestorage.app",
  messagingSenderId: "1094478454572",
  appId: "1:1094478454572:web:eeb7973e0adb4648859689"
};

// Production project only. Never accept test credentials or run on a test URL.
if (window.location.origin !== "https://miss2027.onrender.com") throw Error("Origine de production interdite.");
if (firebaseConfig.projectId !== "miss2027" || firebaseConfig.databaseURL !== "https://miss2027-default-rtdb.europe-west1.firebasedatabase.app") throw Error("Configuration Firebase officielle invalide.");
if (!/^[a-zA-Z0-9_-]{1,128}$/.test(import.meta.env.VITE_ADMIN_UID||"")) throw Error("Régie officielle : UID administrateur manquant.");

// Named Firebase apps have independent auth persistence keys in the same browser.
export const simulatedPlayerApp=testPlayerAppName(window.location.href);
export const adminSession=isAdminSession(window.location.href);
const appName=sessionAppName(window.location.href);
const app = appName?initializeApp(firebaseConfig,appName):initializeApp(firebaseConfig);
export const database = getDatabase(app);
// The default app keeps the normal persistent identity; each simulator URL
// has its own named app and persistent identity, including after refresh.
export const auth = initializeAuth(app, {
  persistence: [browserLocalPersistence, browserSessionPersistence],
  popupRedirectResolver: browserPopupRedirectResolver,
});

// French-language Firebase authentication emails and flows on the test site.
auth.languageCode = "fr";
