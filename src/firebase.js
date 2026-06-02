// ─────────────────────────────────────────────────────────────
//  PASTE YOUR FIREBASE CONFIG HERE
//  Get it from: Firebase Console → Project Settings → Your Apps
// ─────────────────────────────────────────────────────────────
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth, signInAnonymously } from "firebase/auth";
 
const firebaseConfig = {
  apiKey: "AIzaSyCZpl-7O91MoHyw3HGnk44kIpdiOWPitfc",
  authDomain: "medicine-reminder-system-97da8.firebaseapp.com",
  databaseURL: "https://medicine-reminder-system-e92e2-default-rtdb.firebaseio.com/",
  projectId: "medicine-reminder-system-97da8",
  storageBucket: "medicine-reminder-system-97da8.firebasestorage.app",
  messagingSenderId: "376576279416",
  appId: "1:376576279416:web:0b8bfdadf10f99c04cfe8d",
};
 
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

signInAnonymously(auth)
  .then(() => {
    console.log("Firebase anonymous sign-in succeeded.");
  })
  .catch((error) => {
    console.warn("Firebase anonymous sign-in failed:", error.code, error.message);
  });
 
