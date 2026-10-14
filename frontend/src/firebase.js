// Firebase initialization for TalkMate AI
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyB1n-FTRM96mXPDHU9Y2oAfnlx_CQnUGKg",
  authDomain: "talkmate-ai-6a77b.firebaseapp.com",
  projectId: "talkmate-ai-6a77b",
  storageBucket: "talkmate-ai-6a77b.firebasestorage.app",
  messagingSenderId: "301222172199",
  appId: "1:301222172199:web:c781fb3eb1cc205119a002",
  measurementId: "G-LJKGESV34D"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Google Sign-In helper function
export async function signInWithGooglePopup() {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, googleProvider);
  return result.user; // contains email, displayName, photoURL, uid
}

// Logout helper
export async function logOutFirebase() {
  await signOut(auth);
}

export default app;
