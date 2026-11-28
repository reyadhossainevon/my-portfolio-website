import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCUnKVSeMsxFqEt6svVmtmZMxVfBuwcGzs",
  authDomain: "reyads-portfolio.firebaseapp.com",
  projectId: "reyads-portfolio",
  storageBucket: "reyads-portfolio.firebasestorage.app",
  messagingSenderId: "643014458190",
  appId: "1:643014458190:web:74aa280287cfb5279cbc1f",
  measurementId: "G-2M6Q45L2N4"
};

export const ADMIN_EMAIL = "reyadhasan266@gmail.com";
export const isFirebaseConfigured = true;

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);