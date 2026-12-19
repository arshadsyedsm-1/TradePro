
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDgkWrFdEk8qZat9EQqy0lzOYmM8I6pjU4",
  authDomain: "tradepro-internship.firebaseapp.com",
  projectId: "tradepro-internship",
  storageBucket: "tradepro-internship.firebasestorage.app",
  messagingSenderId: "8355135334",
  appId: "1:8355135334:web:ca709ea6a995f86bc892a7",
  measurementId: "G-K5B995H6NM",
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

if (typeof window !== "undefined") {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(
      "6LeJlUsuAAAAAF99jmXXkx2G4CBJkb3QK77-X4tA"
    ),
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = getAuth(app);
export const db = getFirestore(app);
