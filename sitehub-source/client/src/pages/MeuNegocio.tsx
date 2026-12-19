import { useEffect, useState } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { ArrowLeft, BriefcaseBusiness, Check, Loader2, LogIn, LogOut, Mail, Save } from "lucide-react";
import { Link } from "wouter";
import { firebaseDb } from "@/lib/firebase";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { Wordmark } from "@/components/Brand";

export default function MeuNegocio() {
  const { user, loading, error, clearError, signInGoogle, signInEmail, signUpEmail, logout } = useFirebaseAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    document.title = "Acessar meu negócio — Vitrine";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(firebaseDb, "businesses", user.uid)).then(snapshot => {
      const data = snapshot.data();
      if (data) {
        setBusinessName(data.businessName ?? "");
        setWhatsapp(data.whatsapp ?? "");
      }
    });
  }, [user]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email || !password) return;
    try {
      if (mode === "login") await signInEmail(email, password);
      else await signUpEmail(email, password);
    } catch {
      // A mensagem amigável já é exibida pelo contexto.
    }
  };

  const saveBusiness = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setSaved(false);
    await setDoc(doc(firebaseDb, "businesses", user.uid), {
      ownerUid: user.uid,
      ownerEmail: user.email ?? "",
      businessName,
      whatsapp,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    setSaving(false);
    setSaved(true);
  };

  return (
    <div className="min-h-screen bg-paper paper-grid text-ink">
      <header className="border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5">
          <Link href="/"><Wordmark /></Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-medium text-stone hover:text-ink"><ArrowLeft className="size-4" /> Vitrion Sites</Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-5 py-14 sm:py-20">
        {loading ? <div className="grid min-h-[45vh] place-items-center"><Loader2 className="size-7 animate-spin text-stone" /></div> : !user ? (
          <section className="mx-auto max-w-md animate-fade-up rounded-[30px] border border-ink/10 bg-white p-7 shadow-[0_30px_80px_-45px_rgba(14,14,16,.45)] sm:p-10">
            <div className="grid size-14 place-items-center rounded-2xl bg-ink text-paper"><BriefcaseBusiness className="size-6" /></div>
            <span className="mt-7 block text-[12px] font-semibold uppercase tracking-[.18em] text-stone">Área exclusiva</span>
            <h1 className="mt-3 font-display text-[44px] leading-none">Acessar meu negócio</h1>
            <p className="mt-4 text-[15px] leading-relaxed text-stone">Entre com a conta usada no cadastro para acessar e atualizar os dados do seu negócio.</p>
            <button onClick={() => void signInGoogle()} className="mt-7 flex w-full items-center justify-center gap-3 rounded-full border border-ink/15 bg-white px-5 py-3.5 text-[14px] font-semibold transition hover:bg-paper"><span className="grid size-6 place-items-center rounded-full bg-paper text-[12px] font-bold">G</span> Continuar com Google</button>
            <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-stone"><span className="h-px flex-1 bg-ink/10" /> ou <span className="h-px flex-1 bg-ink/10" /></div>
            <form onSubmit={submit} className="space-y-3">
              <label className="block text-[12px] font-semibold">E-mail<input value={email} onChange={e => { setEmail(e.target.value); clearError(); }} type="email" required placeholder="voce@exemplo.com" className="mt-1.5 h-12 w-full rounded-xl border border-ink/10 bg-paper px-4 outline-none focus:border-ink" /></label>
              <label className="block text-[12px] font-semibold">Senha<input value={password} onChange={e => { setPassword(e.target.value); clearError(); }} type="password" required minLength={6} placeholder="Mínimo de 6 caracteres" className="mt-1.5 h-12 w-full rounded-xl border border-ink/10 bg-paper px-4 outline-none focus:border-ink" /></label>
              {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{error}</p>}
              <button className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper transition hover:bg-ink/85"><Mail className="size-4" /> {mode === "login" ? "Entrar com e-mail" : "Criar minha conta"}</button>
            </form>
            <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); clearError(); }} className="mt-5 w-full text-center text-[13px] text-stone underline underline-offset-4">{mode === "login" ? "Ainda não tenho uma conta" : "Já tenho uma conta"}</button>
          </section>
        ) : (
          <section className="animate-fade-up">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><span className="text-[12px] font-semibold uppercase tracking-[.18em] text-stone">Conta conectada</span><h1 className="mt-3 font-display text-[50px] leading-none">Meu <em>negócio</em></h1><p className="mt-4 text-[15px] text-stone">{user.email}</p></div>
              <button onClick={() => void logout()} className="inline-flex items-center gap-2 self-start rounded-full border border-ink/15 bg-white px-4 py-2.5 text-[13px] font-semibold sm:self-auto"><LogOut className="size-4" /> Sair</button>
            </div>
            <form onSubmit={saveBusiness} className="mt-10 max-w-2xl rounded-[28px] border border-ink/10 bg-white p-7 shadow-sm sm:p-9">
              <div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-lime"><BriefcaseBusiness className="size-5" /></div><div><h2 className="text-[20px] font-semibold">Dados do negócio</h2><p className="text-[13px] text-stone">Essas informações ficam vinculadas à sua conta Firebase.</p></div></div>
              <label className="mt-7 block text-[12px] font-semibold">Nome do negócio<input value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Ex.: Aurora Studio" className="mt-1.5 h-12 w-full rounded-xl border border-ink/10 bg-paper px-4 outline-none focus:border-ink" /></label>
              <label className="mt-4 block text-[12px] font-semibold">WhatsApp<input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="(11) 99999-9999" className="mt-1.5 h-12 w-full rounded-xl border border-ink/10 bg-paper px-4 outline-none focus:border-ink" /></label>
              <button disabled={saving} className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper disabled:opacity-60">{saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : <Save className="size-4" />}{saving ? "Salvando..." : saved ? "Salvo no Firebase" : "Salvar dados"}</button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
