import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { firebaseAuth, googleProvider } from "@/lib/firebase";
import { claimSitesFor, isAdminEmail, upsertBusinessProfile } from "@/lib/db";

function readableAuthError(error: unknown) {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    "auth/email-already-in-use": "Este e-mail já está cadastrado. Tente entrar.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/user-not-found": "Não encontramos uma conta com este e-mail.",
    "auth/invalid-email": "Digite um e-mail válido.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    "auth/popup-closed-by-user": "A janela de login foi fechada.",
    "auth/popup-blocked": "O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.",
    "auth/network-request-failed": "Sem conexão com a internet. Tente novamente.",
  };
  return messages[code ?? ""] ?? "Não foi possível concluir o acesso agora. Tente novamente.";
}

type FirebaseAuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string;
  isAdmin: boolean;
  clearError: () => void;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, name?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const synced = useRef<string | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(firebaseAuth, currentUser => {
        setUser(currentUser);
        setLoading(false);
      }),
    [],
  );

  // Ao entrar: atualiza o perfil e "assume" sites criados pelo administrador com o mesmo e-mail.
  useEffect(() => {
    if (!user || synced.current === user.uid) return;
    synced.current = user.uid;
    void (async () => {
      await upsertBusinessProfile(user);
      if (user.email) await claimSitesFor(user.uid, user.email).catch(() => 0);
    })();
  }, [user]);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setError("");
    try {
      return await action();
    } catch (err) {
      setError(readableAuthError(err));
      throw err;
    }
  }, []);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      loading,
      error,
      isAdmin: isAdminEmail(user?.email),
      clearError: () => setError(""),
      signInGoogle: async () => {
        await run(() => signInWithPopup(firebaseAuth, googleProvider));
      },
      signInEmail: async (email, password) => {
        await run(() => signInWithEmailAndPassword(firebaseAuth, email.trim(), password));
      },
      signUpEmail: async (email, password, name) => {
        await run(async () => {
          const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
          if (name) await updateProfile(cred.user, { displayName: name });
        });
      },
      resetPassword: async email => {
        await run(() => sendPasswordResetEmail(firebaseAuth, email.trim()));
      },
      logout: async () => {
        await run(() => signOut(firebaseAuth));
      },
    }),
    [user, loading, error, run],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) throw new Error("useFirebaseAuth precisa estar dentro de FirebaseAuthProvider");
  return context;
}
