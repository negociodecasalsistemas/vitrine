import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAvX7WuwC8_Yvl4Bn_-GNSnG_4zPjtbP3g",
  authDomain: "meusitevitrine.firebaseapp.com",
  projectId: "meusitevitrine",
  storageBucket: "meusitevitrine.firebasestorage.app",
  messagingSenderId: "400573640254",
  appId: "1:400573640254:web:208a435d7e956cd2ec2b6f",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firebaseDb = getFirestore(firebaseApp);
export const googleProvider = new GoogleAuthProvider();

// Desenvolvimento local opcional: use VITE_FIREBASE_EMULATOR=1 para rodar contra
// os emuladores do Firebase (não afeta produção).
if (import.meta.env.VITE_FIREBASE_EMULATOR === "1") {
  connectAuthEmulator(firebaseAuth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(firebaseDb, "127.0.0.1", 8080);
}
