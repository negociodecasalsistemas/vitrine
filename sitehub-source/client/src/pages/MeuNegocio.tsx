import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  Pencil,
  Save,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import {
  computeStatus,
  getBusinessProfile,
  requestCancellation,
  saveBusinessProfile,
  subscribeMyPayments,
  subscribeMySites,
  undoCancellation,
  type PaymentEvent,
  type Site,
} from "@/lib/db";
import { brl, fmtDate, formatPhone, onlyDigits } from "@/lib/format";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import { stripUploadedImages } from "@shared/siteContent";
import DemoThumb from "@/components/DemoThumb";
import { Wordmark } from "@/components/Brand";
import { LogoutButton, Notice, StatCard, StatusPill } from "@/components/panel";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function MeuNegocio() {
  const { user, loading, error, clearError, isAdmin, logout } = useFirebaseAuth();
  const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const returnTo = search.get("voltar");

  useEffect(() => {
    document.title = "Acessar meu negócio · Vitrion Sites";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (user && returnTo && returnTo.startsWith("/")) window.location.replace(returnTo);
  }, [user, returnTo]);

  return (
    <div className="min-h-screen bg-paper paper-grid text-ink">
      <header className="border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <Link href="/">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-lime">
                <ShieldCheck className="size-3.5" /> Painel Vitrion
              </Link>
            )}
            {user && <LogoutButton onLogout={() => void logout()} />}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-14">
        {loading ? (
          <div className="grid min-h-[45vh] place-items-center">
            <Loader2 className="size-7 animate-spin text-stone" />
          </div>
        ) : !user ? (
          <LoginCard error={error} clearError={clearError} />
        ) : (
          <Dashboard siteCountHint={returnTo} />
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */

function LoginCard({ error, clearError }: { error: string; clearError: () => void }) {
  const { signInGoogle, signInEmail, signUpEmail, resetPassword } = useFirebaseAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    try {
      if (mode === "login") await signInEmail(email, password);
      else await signUpEmail(email, password, name || undefined);
    } catch {
      /* mensagem exibida pelo contexto */
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-md animate-fade-up rounded-[30px] border border-ink/10 bg-white p-6 shadow-[0_30px_80px_-45px_rgba(14,14,16,.45)] sm:p-10">
      <div className="grid size-14 place-items-center rounded-2xl bg-ink text-paper">
        <BriefcaseBusiness className="size-6" />
      </div>
      <span className="mt-7 block text-[12px] font-semibold uppercase tracking-[.18em] text-stone">Área do cliente</span>
      <h1 className="mt-3 font-display text-[40px] leading-none sm:text-[44px]">Acessar meu negócio</h1>
      <p className="mt-4 text-[14.5px] leading-relaxed text-stone">Entre com a conta usada na compra para editar seus sites e acompanhar as mensalidades.</p>
      <button
        onClick={() => void signInGoogle().catch(() => undefined)}
        className="mt-7 flex w-full items-center justify-center gap-3 rounded-full border border-ink/15 bg-white px-5 py-3.5 text-[14px] font-semibold transition hover:bg-paper"
      >
        <GoogleMark /> Continuar com Google
      </button>
      <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-stone">
        <span className="h-px flex-1 bg-ink/10" /> ou <span className="h-px flex-1 bg-ink/10" />
      </div>
      <form onSubmit={submit} className="grid gap-3">
        {mode === "signup" && (
          <label className="grid gap-1.5">
            <span className="text-[12.5px] font-medium text-stone">Seu nome</span>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Maria Silva" className="field" autoComplete="name" />
          </label>
        )}
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-medium text-stone">E-mail</span>
          <input
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              clearError();
            }}
            type="email"
            required
            placeholder="voce@exemplo.com"
            autoComplete="email"
            className="field"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="flex items-center justify-between text-[12.5px] font-medium text-stone">
            Senha
            {mode === "login" && (
              <button
                type="button"
                className="text-[12px] text-stone underline underline-offset-2"
                onClick={async () => {
                  if (!email) return toast.error("Digite seu e-mail primeiro");
                  try {
                    await resetPassword(email);
                    toast.success("Enviamos um link para redefinir a senha.");
                  } catch {
                    /* erro exibido */
                  }
                }}
              >
                Esqueci a senha
              </button>
            )}
          </span>
          <input
            value={password}
            onChange={e => {
              setPassword(e.target.value);
              clearError();
            }}
            type="password"
            required
            minLength={6}
            placeholder="Mínimo de 6 caracteres"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="field"
          />
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-700">{error}</p>}
        <button disabled={busy} className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-70">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />} {mode === "login" ? "Entrar com e-mail" : "Criar minha conta"}
        </button>
      </form>
      <button
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          clearError();
        }}
        className="mt-5 w-full text-center text-[13px] text-stone underline underline-offset-4"
      >
        {mode === "login" ? "Ainda não tenho uma conta" : "Já tenho uma conta"}
      </button>
    </section>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Painel                                                              */
/* ------------------------------------------------------------------ */

function Dashboard({ siteCountHint }: { siteCountHint: string | null }) {
  const { user, isAdmin } = useFirebaseAuth();
  const { priceLabel } = usePublicConfig();
  const [sites, setSites] = useState<Site[] | null>(null);
  const [payments, setPayments] = useState<PaymentEvent[]>([]);
  const uid = user?.uid ?? "";

  useEffect(() => {
    if (!uid) return;
    const a = subscribeMySites(uid, list => setSites(list.sort((x, y) => (y.createdAt?.getTime() ?? 0) - (x.createdAt?.getTime() ?? 0))));
    const b = subscribeMyPayments(uid, setPayments);
    return () => {
      a();
      b();
    };
  }, [uid]);

  const stats = useMemo(() => {
    const list = sites ?? [];
    const live = list.filter(s => ["active", "expiring"].includes(computeStatus(s))).length;
    const pending = list.filter(s => ["pending", "expired", "unpaid"].includes(computeStatus(s))).length;
    const next = list
      .map(s => s.subscription?.nextPaymentDate)
      .filter((d): d is Date => !!d && d.getTime() > Date.now())
      .sort((a, b) => a.getTime() - b.getTime())[0];
    const paid = payments.filter(p => p.status === "approved").reduce((sum, p) => sum + p.amount, 0);
    return { total: list.length, live, pending, next, paid };
  }, [sites, payments]);

  const firstName = (user?.displayName || "").split(" ")[0];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">Painel do cliente</span>
          <h1 className="mt-2 font-display text-[44px] leading-none sm:text-[58px]">
            Olá{firstName ? <>, <em>{firstName}</em></> : null}. Seus <em>sites</em>
          </h1>
          <p className="mt-3 text-[14.5px] text-stone">{user?.email}</p>
        </div>
        <Link href="/" className="inline-flex items-center gap-2 self-start rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper sm:self-auto">
          <ShoppingBag className="size-4" /> Comprar outro modelo
        </Link>
      </div>

      {siteCountHint && <div className="mt-6"><Notice tone="info">Entre para finalizar a compra do seu site.</Notice></div>}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Sites no ar" value={stats.live} tone="good" />
        <StatCard label="Aguardando" value={stats.pending} tone={stats.pending ? "warn" : "default"} />
        <StatCard label="Próxima cobrança" value={stats.next ? fmtDate(stats.next).slice(0, 5) : "—"} hint={stats.next ? fmtDate(stats.next) : "Sem assinatura"} />
        <StatCard label="Total pago" value={brl(stats.paid)} hint={`Mensalidade ${priceLabel}`} />
      </div>

      <h2 className="mt-10 text-[18px] font-semibold">Meus sites</h2>
      {sites === null ? (
        <div className="grid min-h-[200px] place-items-center">
          <Loader2 className="size-6 animate-spin text-stone" />
        </div>
      ) : sites.length === 0 ? (
        <div className="mt-4 rounded-[28px] border border-dashed border-ink/15 bg-white p-10 text-center">
          <p className="text-[15px] text-stone">Você ainda não tem sites. Escolha um modelo na vitrine para começar.</p>
          <Link href="/" className="mt-5 inline-block rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">
            Ver modelos
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((site, i) => (
            <SiteCard key={site.id} site={site} index={i} isAdmin={isAdmin} />
          ))}
        </div>
      )}

      <div className="mt-12 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel-card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Histórico de pagamentos</h2>
            <span className="text-[12.5px] text-stone">{payments.length} registros</span>
          </div>
          {payments.length === 0 ? (
            <p className="mt-4 text-[14px] text-stone">Nenhum pagamento registrado ainda.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/5">
              {payments.slice(0, 12).map(p => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium">{p.siteName || "Meu site"}</div>
                    <div className="text-[12.5px] text-stone">{fmtDate(p.date)}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[14px] font-semibold">{brl(p.amount)}</span>
                    <PaymentBadge status={p.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <AccountCard />
      </div>
    </div>
  );
}

function PaymentBadge({ status }: { status: PaymentEvent["status"] }) {
  const map = {
    approved: ["Pago", "bg-emerald-50 text-emerald-700"],
    rejected: ["Recusado", "bg-red-50 text-red-700"],
    pending: ["Pendente", "bg-amber-50 text-amber-700"],
    refunded: ["Reembolsado", "bg-stone-100 text-stone-700"],
    canceled: ["Cancelado", "bg-stone-100 text-stone-700"],
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${map[1]}`}>{map[0]}</span>;
}

function SiteCard({ site, index, isAdmin }: { site: Site; index: number; isAdmin: boolean }) {
  const { config } = usePublicConfig();
  const niche = nicheBySlug(site.nicheSlug);
  const [copied, setCopied] = useState(false);
  if (!niche) return null;
  const palette = paletteById(isPaletteId(site.palette) ? site.palette : niche.defaultColor);
  const status = computeStatus(site);
  const live = status === "active" || status === "expiring";
  const thumbContent = stripUploadedImages(site.content);
  const link = `${window.location.origin}/s/${site.id}`;
  const canCancel = live && !site.subscription?.cancelRequestedAt && !!site.subscription?.nextPaymentDate;
  const pixRenewalDue = live && site.subscription?.paymentMethod === "pix" && !!site.subscription?.nextPaymentDate && site.subscription.nextPaymentDate.getTime() <= Date.now() + 5 * 86400000;

  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(true);
    toast.success("Link copiado");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <article className="group overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-ink/5 bg-paper">
        <DemoThumb niche={niche} palette={palette} content={thumbContent} whatsapp={site.whatsapp} offset={0} className="pointer-events-none h-full" />
        <span className="absolute left-3 top-3">
          <StatusPill status={status} className="shadow-sm" />
        </span>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-semibold">{site.content?.brandName || site.businessName || niche.brand.name}</h3>
            <p className="mt-0.5 text-[12.5px] text-stone">{niche.name}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-stone">
            <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: palette.swatch }} />
            {palette.label}
          </span>
        </div>

        <div className="mt-4 grid gap-1.5 rounded-2xl bg-paper px-4 py-3 text-[12.5px]">
          <div className="flex justify-between gap-3">
            <span className="text-stone">Próxima cobrança</span>
            <span className="font-semibold">{fmtDate(site.subscription?.nextPaymentDate)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-stone">Mensalidade</span>
            <span className="font-semibold">{brl(site.subscription?.amount || config.price)}</span>
          </div>
          {site.subscription?.cancelRequestedAt && (
            <div className="flex justify-between gap-3 text-amber-700">
              <span>Cancelamento</span>
              <span className="font-semibold">Solicitado</span>
            </div>
          )}
          {site.lastEditedBy === "admin" && <div className="text-stone">Ajustado pelo suporte em {fmtDate(site.lastEditedAt)}</div>}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href={`/painel/${site.id}`} className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-paper transition hover:bg-ink/85">
            <Pencil className="size-3.5" /> Editar site
          </Link>
          {live ? (
            <a href={`/s/${site.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 text-[13px] font-semibold transition hover:bg-paper">
              <ExternalLink className="size-3.5" /> Abrir
            </a>
          ) : (
            <Link href={`/pagamento/${site.id}`} className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-4 py-2.5 text-[13px] font-semibold">
              <CreditCard className="size-3.5" /> {status === "canceled" ? "Reativar" : "Pagar"}
            </Link>
          )}
        </div>
        {pixRenewalDue && (
          <Link href={`/pagamento/${site.id}`} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-[13px] font-semibold text-white">
            <CreditCard className="size-3.5" /> Renovar mensalidade com Pix
          </Link>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button onClick={copy} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/10 px-3 py-2 text-[12.5px] font-medium text-stone hover:text-ink">
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} Link
          </button>
          {(isAdmin || !live) && (
            <a href={`/s/${site.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/10 px-3 py-2 text-[12.5px] font-medium text-stone hover:text-ink">
              <Eye className="size-3.5" /> Prévia
            </a>
          )}
        </div>

        {site.subscription?.cancelRequestedAt ? (
          <button
            onClick={async () => {
              await undoCancellation(site.id);
              toast.success("Cancelamento desfeito. Sua assinatura continua.");
            }}
            className="mt-3 w-full text-center text-[12.5px] font-medium text-emerald-700 underline underline-offset-4"
          >
            Desfazer cancelamento
          </button>
        ) : (
          canCancel && <CancelDialog siteId={site.id} />
        )}
      </div>
    </article>
  );
}

function CancelDialog({ siteId }: { siteId: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button className="mt-3 w-full text-center text-[12.5px] font-medium text-stone underline underline-offset-4 hover:text-red-700">Cancelar assinatura</button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-[24px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-[28px] font-normal">Cancelar a assinatura?</AlertDialogTitle>
          <AlertDialogDescription className="text-[14px]">
            Você pode cancelar quando quiser. O site continua no ar até o fim do período já pago e depois fica offline. Todos os seus textos e imagens ficam salvos — é só pagar novamente para reativar.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Manter assinatura</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-full bg-red-600 hover:bg-red-700"
            onClick={async () => {
              await requestCancellation(siteId);
              toast("Cancelamento solicitado. O site não será renovado.");
            }}
          >
            Sim, cancelar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function AccountCard() {
  const { user } = useFirebaseAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    getBusinessProfile(user.uid).then(p => {
      setName(p?.name || user.displayName || "");
      setPhone(p?.phone ? formatPhone(p.phone) : "");
    });
  }, [user?.uid]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    await saveBusinessProfile(user.uid, { name, phone: onlyDigits(phone) });
    setSaving(false);
    setSaved(true);
    toast.success("Dados salvos");
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <section className="panel-card p-5 sm:p-6">
      <h2 className="text-[16px] font-semibold">Minha conta</h2>
      <form onSubmit={save} className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-medium text-stone">Nome</span>
          <input value={name} onChange={e => setName(e.target.value)} className="field" placeholder="Seu nome" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-medium text-stone">WhatsApp</span>
          <input value={phone} onChange={e => setPhone(formatPhone(e.target.value))} className="field" inputMode="tel" placeholder="(11) 99999-9999" />
        </label>
        <div className="text-[12.5px] text-stone">E-mail: {user?.email}</div>
        <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60">
          {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : <Save className="size-4" />} Salvar
        </button>
      </form>
      <div className="mt-5 rounded-2xl bg-paper p-4 text-[12.5px] leading-relaxed text-stone">
        <div className="flex items-center gap-1.5 font-semibold text-ink">
          <XCircle className="size-3.5" /> Se uma cobrança falhar
        </div>
        Seu site fica offline no vencimento, mas nada é apagado. Atualize o cartão ou pague novamente pelo botão "Pagar".{" "}
        <Link href="/" className="inline-flex items-center gap-0.5 underline">
          voltar à vitrine <ArrowRight className="size-3" />
        </Link>
      </div>
    </section>
  );
}
