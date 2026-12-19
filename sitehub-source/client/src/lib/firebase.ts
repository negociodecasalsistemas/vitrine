import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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
