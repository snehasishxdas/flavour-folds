import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, deleteUser } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyChKW4i99wnxFU4iygfaEctYBc6N0ZbUlc",
  authDomain: "flavour-folds.firebaseapp.com",
  databaseURL: "https://flavour-folds-default-rtdb.firebaseio.com",
  projectId: "flavour-folds",
  storageBucket: "flavour-folds.firebasestorage.app",
  messagingSenderId: "1093964480628",
  appId: "1:1093964480628:web:f48c9c1968fe4efc34d121",
  measurementId: "G-6QH8WBKP00"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, deleteUser };
export const database = getDatabase(app);
