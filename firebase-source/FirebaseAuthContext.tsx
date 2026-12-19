import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { firebaseAuth, googleProvider } from "@/lib/firebase";

function readableAuthError(error: unknown) {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    "auth/email-already-in-use": "Este e-mail já está cadastrado. Tente entrar.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-email": "Digite um e-mail válido.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/popup-closed-by-user": "A janela de login foi fechada.",
    "auth/popup-blocked": "O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.",
  };
  return messages[code ?? ""] ?? "Não foi possível concluir o acesso agora. Tente novamente.";
}

type FirebaseAuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string;
  clearError: () => void;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => onAuthStateChanged(firebaseAuth, currentUser => {
    setUser(currentUser);
    setLoading(false);
  }), []);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
    } catch (error) {
      setError(readableAuthError(error));
      throw error;
    }
  };

  const value = useMemo<FirebaseAuthContextValue>(() => ({
    user,
    loading,
    error,
    clearError: () => setError(""),
    signInGoogle: () => run(() => signInWithPopup(firebaseAuth, googleProvider)),
    signInEmail: (email, password) => run(() => signInWithEmailAndPassword(firebaseAuth, email, password)),
    signUpEmail: (email, password) => run(() => createUserWithEmailAndPassword(firebaseAuth, email, password)),
    logout: () => run(() => signOut(firebaseAuth)),
  }), [user, loading, error]);

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) throw new Error("useFirebaseAuth precisa estar dentro de FirebaseAuthProvider");
  return context;
}
