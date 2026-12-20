import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ArrowLeft, CalendarClock, Check, Copy, CreditCard, Loader2, Lock, QrCode, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import { addMonths, isLive, subscribeSite, type Site } from "@/lib/db";
import { createCardToken, createPreapproval } from "@/lib/mercadopago";
import { cancelPixCharge, confirmCardSubscription, createPixCharge, getPixStatus, releasePromo, reservePromo, resumePixCharge, type PixCharge, type PromoQuote } from "@/lib/checkout-api";
import { brl, formatCardNumber, formatCpf, formatExpiry, isValidCpf, mpDetailLabel, onlyDigits, whatsappLink } from "@/lib/format";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import { Wordmark } from "@/components/Brand";
import { WhatsAppIcon } from "@/components/demo/DemoSite";
import NotFound from "./NotFound";
import { PanelShell } from "@/components/panel";

export default function Checkout() {
  const { id = "" } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, loading: authLoading } = useFirebaseAuth();
  const { config } = usePublicConfig();
  const [site, setSite] = useState<Site | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<"denied" | "missing" | null>(null);

  useEffect(() => {
    document.title = "Pagamento · assinatura mensal";
    window.scrollTo(0, 0);
    return subscribeSite(id, (s, err) => {
      setLoaded(true);
      if (s) setSite(s);
      else setError(err?.code === "permission-denied" ? "denied" : "missing");
    });
  }, [id]);

  const niche = site ? nicheBySlug(site.nicheSlug) : undefined;
  const pal = site && niche ? paletteById(isPaletteId(site.palette) ? site.palette : niche.defaultColor) : null;
  const isOwner = !!site && !!user && (site.ownerUid === user.uid || (!!user.email && site.ownerEmail === user.email.toLowerCase()));
  const amount = config.price || site?.subscription?.baseAmount || site?.subscription?.amount || 99;
  const alreadyLive = site ? isLive(site) : false;
  const nextPaymentDate = site?.subscription?.nextPaymentDate;
  const pixRenewalWindow = site?.subscription?.paymentMethod === "pix" && !!nextPaymentDate && nextPaymentDate.getTime() <= Date.now() + 5 * 86400000;
  const renewing = !!nextPaymentDate;

  if (!loaded || authLoading) return <Loading />;
  if (error === "missing") return <NotFound />;
  if (error === "denied" || !site || !niche || !pal)
    return (
      <PanelShell kicker="Pagamento" title="Sem acesso a este pedido">
        <p className="text-stone">Entre com a conta usada na compra para continuar.</p>
        <Link href="/meu-negocio" className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">Entrar</Link>
      </PanelShell>
    );
  if (!user || !isOwner)
    return (
      <PanelShell kicker="Pagamento" title="Entre na sua conta">
        <p className="text-stone">Para pagar este site, entre com a conta dona do pedido.</p>
        <Link href={`/meu-negocio?voltar=${encodeURIComponent(`/pagamento/${site.id}`)}`} className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">Entrar e continuar</Link>
      </PanelShell>
    );
  if (alreadyLive && !site.subscription?.cancelRequestedAt && !pixRenewalWindow)
    return (
      <PanelShell kicker="Tudo certo" title="Seu site já está no ar">
        <p className="text-stone">Não é preciso pagar novamente. Próxima cobrança: {nextPaymentDate?.toLocaleDateString("pt-BR")}.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <a href={`/s/${site.id}`} className="rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">Abrir meu site</a>
          <Link href="/meu-negocio" className="rounded-full border border-ink/15 bg-white px-5 py-3 text-[14px] font-semibold">Ir para meu painel</Link>
        </div>
      </PanelShell>
    );

  return (
    <CheckoutForm
      site={site}
      nicheName={niche.name}
      paletteLabel={pal.label}
      paletteSwatch={pal.swatch}
      amount={amount}
      renewing={renewing}
      checkoutEnabled={config.checkoutEnabled}
      publicKey={config.mpPublicKey}
      supportWhatsapp={config.supportWhatsapp}
      email={user.email ?? ""}
      userName={user.displayName ?? ""}
      onDone={() => navigate(`/pedido/${site.id}?novo=1`)}
    />
  );
}

function Loading() {
  return <div className="grid min-h-screen place-items-center bg-paper"><Loader2 className="size-7 animate-spin text-stone" /></div>;
}

type FormState = { cardholderName: string; cpf: string; email: string; cardNumber: string; expiry: string; cvv: string };
type PayMethod = "card" | "pix";

function CheckoutForm(props: {
  site: Site;
  nicheName: string;
  paletteLabel: string;
  paletteSwatch: string;
  amount: number;
  renewing: boolean;
  checkoutEnabled: boolean;
  publicKey: string;
  supportWhatsapp: string;
  email: string;
  userName: string;
  onDone: () => void;
}) {
  const { site } = props;
  const [form, setForm] = useState<FormState>({
    cardholderName: props.userName || site.ownerName || "",
    cpf: "",
    email: props.email || "",
    cardNumber: "",
    expiry: "",
    cvv: "",
  });
  const [method, setMethod] = useState<PayMethod>(site.subscription?.paymentMethod === "pix" ? "pix" : "card");
  const [sending, setSending] = useState(false);
  const [resumingPix, setResumingPix] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<PromoQuote | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [pixCharge, setPixCharge] = useState<PixCharge | null>(null);
  const pixAttemptId = useRef<string | null>(null);
  const [copied, setCopied] = useState(false);

  const nextDate = useMemo(() => {
    const now = new Date();
    const due = site.subscription?.nextPaymentDate;
    const base = site.subscription?.paymentMethod === "pix" && due && due.getTime() > now.getTime() ? due : now;
    return addMonths(base, 1);
  }, [site.subscription?.nextPaymentDate, site.subscription?.paymentMethod]);
  const chargeDay = nextDate.getDate();
  const testMode = props.publicKey.startsWith("TEST-");
  const activePromoMonths = Number(site.subscription?.promoMonthsRemaining ?? 0);
  const activePromoPercent = Number(site.subscription?.promoDiscountPercent ?? 0);
  const hasActivePromo = activePromoMonths > 0 && activePromoPercent > 0;
  const appliedPercent = promo?.discountPercent ?? (hasActivePromo ? activePromoPercent : 0);
  const discountedAmount = promo?.amount ?? (appliedPercent ? Number((props.amount * (100 - appliedPercent) / 100).toFixed(2)) : props.amount);
  const set = (k: keyof FormState, v: string) => setForm(f => ({ ...f, [k]: v }));
  const cardAvailable = !!props.publicKey && props.checkoutEnabled;
  const pixAvailable = props.checkoutEnabled;
  const notConfigured = !props.publicKey;
  const pixAttemptStorageKey = `vitrion:pix-attempt:${site.id}`;
  const waMsg = `Olá! Preciso de ajuda para pagar o site ${site.businessName || props.nicheName} (pedido ${site.id}).`;

  useEffect(() => {
    let alive = true;
    void resumePixCharge(site.id)
      .then(({ charge }) => { if (alive && charge) { sessionStorage.removeItem(pixAttemptStorageKey); pixAttemptId.current = null; setPixCharge({ ...charge, reused: true }); setMethod("pix"); } })
      .catch(() => undefined)
      .finally(() => { if (alive) setResumingPix(false); });
    return () => { alive = false; };
  }, [site.id, pixAttemptStorageKey]);

  useEffect(() => {
    if (!pixCharge?.paymentId) return;
    let alive = true;
    const check = async () => {
      try {
        const status = await getPixStatus(site.id, pixCharge.paymentId);
        if (!alive) return;
        if (status.status === "approved") {
          toast.success("Pix confirmado! Seu site está sendo liberado.");
          props.onDone();
        } else if (["cancelled", "canceled", "rejected", "refunded"].includes(status.status)) {
          setPixCharge(null);
          toast("Este Pix não está mais pendente. Você pode gerar outro quando quiser.");
        }
      } catch {
        // O webhook continua ativo como confirmação server-side se a consulta falhar.
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 4000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [pixCharge?.paymentId, props.onDone, site.id]);

  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return setErrorMsg("Digite o token promocional.");
    setPromoBusy(true);
    setErrorMsg("");
    try {
      const quote = await reservePromo(site.id, code);
      setPromo(quote);
      setPromoInput(quote.code);
      toast.success(`${quote.discountPercent}% de desconto aplicado por ${quote.months} mês(es).`);
    } catch (error) {
      setErrorMsg((error as Error).message || "Token indisponível.");
    } finally {
      setPromoBusy(false);
    }
  };

  const removePromo = async () => {
    if (!promo) return;
    setPromoBusy(true);
    try {
      await releasePromo(site.id, promo.code, promo.reservationId);
      setPromo(null);
      setPromoInput("");
      toast("Token removido do pagamento.");
    } catch {
      toast.error("Não foi possível liberar o token agora.");
    } finally {
      setPromoBusy(false);
    }
  };

  const submitCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const digits = onlyDigits(form.cardNumber);
    const [mm, yy] = form.expiry.split("/");
    if (form.cardholderName.trim().length < 3) return setErrorMsg("Digite o nome como está impresso no cartão.");
    if (!isValidCpf(form.cpf)) return setErrorMsg("CPF inválido. Confira o número.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErrorMsg("Digite um e-mail válido.");
    if (digits.length < 13 || digits.length > 19) return setErrorMsg("Número do cartão inválido.");
    if (!mm || !yy || Number(mm) < 1 || Number(mm) > 12) return setErrorMsg("Validade inválida (MM/AA).");
    const year = Number(yy) < 100 ? 2000 + Number(yy) : Number(yy);
    if (new Date(year, Number(mm), 1) <= new Date()) return setErrorMsg("O cartão está vencido.");
    if (form.cvv.length < 3) return setErrorMsg("Código de segurança inválido.");

    setSending(true);
    try {
      const token = await createCardToken(props.publicKey, {
        cardNumber: form.cardNumber,
        cardholderName: form.cardholderName,
        cardExpirationMonth: mm,
        cardExpirationYear: String(year),
        securityCode: form.cvv,
        identificationType: "CPF",
        identificationNumber: form.cpf,
        email: form.email,
      });
      const pre = await createPreapproval(props.publicKey, {
        amount: discountedAmount,
        reason: `Vitrion Sites · ${props.nicheName} (mensal)`,
        payerEmail: form.email,
        cardTokenId: token.id,
        externalReference: site.id,
        backUrl: `${window.location.origin}/pedido/${site.id}`,
      });
      if (!["authorized", "pending", "in_process"].includes(pre.status)) {
        throw new Error(`${mpDetailLabel(pre.status_detail || "")}. Confira os dados ou use outro cartão.`);
      }
      await confirmCardSubscription({
        siteId: site.id,
        preapprovalId: pre.id,
        email: form.email,
        promoCode: promo?.code,
        reservationId: promo?.reservationId,
      });
      toast(pre.status === "authorized" ? "Assinatura confirmada. Seu site está sendo liberado." : "Pagamento em análise. Seu site entra no ar assim que for aprovado.");
      props.onDone();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível processar o pagamento.";
      setErrorMsg(message);
      if (promo) await releasePromo(site.id, promo.code, promo.reservationId).catch(() => undefined);
    } finally {
      setSending(false);
    }
  };

  const createPix = async () => {
    setErrorMsg("");
    if (resumingPix) return;
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErrorMsg("Digite um e-mail válido para emitir o Pix.");
    setSending(true);
    try {
      if (!pixAttemptId.current) pixAttemptId.current = sessionStorage.getItem(pixAttemptStorageKey) || crypto.randomUUID().replaceAll("-", "");
      sessionStorage.setItem(pixAttemptStorageKey, pixAttemptId.current);
      const charge = await createPixCharge(site.id, form.email, pixAttemptId.current, promo?.code, promo?.reservationId);
      setPixCharge(charge);
      sessionStorage.removeItem(pixAttemptStorageKey);
      pixAttemptId.current = null;
      setMethod("pix");
      toast.success("Pix pronto. A tela continuará aberta até a confirmação ou o cancelamento.");
    } catch (error) {
      setErrorMsg((error as Error).message || "Não foi possível gerar o Pix.");
    } finally {
      setSending(false);
    }
  };

  const cancelPix = async () => {
    if (!pixCharge) return;
    setSending(true);
    try {
      await cancelPixCharge(site.id, pixCharge.paymentId);
      setPixCharge(null);
      sessionStorage.removeItem(pixAttemptStorageKey);
      pixAttemptId.current = null;
      toast("A cobrança Pix foi cancelada. Você pode tentar novamente.");
    } catch (error) {
      setErrorMsg((error as Error).message || "Não foi possível cancelar o Pix.");
    } finally {
      setSending(false);
    }
  };

  const copyPix = async () => {
    if (!pixCharge?.qrCode) return;
    try {
      await navigator.clipboard.writeText(pixCharge.qrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
      toast.success("Código Pix copiado");
    } catch {
      setErrorMsg("Não foi possível copiar automaticamente. Selecione o código Pix e copie manualmente.");
    }
  };

  return (
    <div className="min-h-screen bg-paper paper-grid text-ink">
      <header className="border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between px-4 sm:h-16 sm:px-6">
          <Link href="/"><Wordmark /></Link>
          <Link href="/meu-negocio" className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-2 text-[13px] font-medium"><ArrowLeft className="size-3.5" /> Meu painel</Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1080px] gap-6 px-4 pb-24 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1fr_380px]">
        <div className="order-2 lg:order-1">
          <div className="panel-card p-5 sm:p-8">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">{props.renewing ? "Renovar mensalidade" : "Assinatura mensal"}</span>
            <h1 className="mt-2 font-display text-[34px] leading-none sm:text-[42px]">{props.renewing ? "Mantenha seu site no ar" : "Coloque seu site no ar"}</h1>
            <p className="mt-3 text-[14px] text-stone sm:text-[15px]">Escolha como prefere pagar por um ambiente personalizado, seguro e sem sair do site.</p>

            {!props.checkoutEnabled && !pixCharge ? (
              <div className="mt-6 grid gap-4">
                <div className="rounded-2xl bg-amber-50 p-4 text-[14px] text-amber-900 ring-1 ring-amber-600/20">Novas assinaturas estão pausadas temporariamente. Seu site e seus dados continuam salvos.</div>
                <a href={whatsappLink(props.supportWhatsapp, waMsg)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-3.5 text-[15px] font-semibold text-white"><WhatsAppIcon className="size-5" /> Falar com o suporte</a>
                <Link href={`/painel/${site.id}`} className="text-center text-[13.5px] text-stone underline underline-offset-4">Ir editando o site enquanto isso</Link>
              </div>
            ) : pixCharge ? (
              <div className="mt-6 rounded-[24px] border border-emerald-700/10 bg-emerald-50/50 p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div><div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-900"><QrCode className="size-4" /> Pix aguardando pagamento</div><p className="mt-1 text-[12.5px] text-stone">Escaneie o QR ou copie o código no aplicativo do seu banco. Esta página verificará a confirmação automaticamente.</p></div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10.5px] font-semibold text-amber-900">Pendente</span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-[190px_1fr] sm:items-center">
                  <div className="mx-auto grid size-[190px] place-items-center rounded-2xl border border-ink/10 bg-white p-3 shadow-sm">
                    <img src={`data:image/png;base64,${pixCharge.qrCodeBase64}`} alt="QR Code Pix para pagamento" className="size-full object-contain" />
                  </div>
                  <div className="grid gap-3">
                    <div><div className="text-[11px] font-semibold uppercase tracking-wide text-stone">Valor deste pagamento</div><div className="mt-1 font-display text-[34px] leading-none">{brl(pixCharge.amount)}</div></div>
                    <div className="rounded-xl bg-white p-3 ring-1 ring-ink/10"><div className="text-[11px] font-semibold uppercase tracking-wide text-stone">Pix copia e cola</div><textarea readOnly value={pixCharge.qrCode} className="mt-1.5 min-h-20 w-full resize-none break-all rounded-lg bg-paper p-2 font-mono text-[10.5px] leading-relaxed text-ink" aria-label="Código Pix copia e cola" /><button onClick={() => void copyPix()} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12px] font-semibold text-paper">{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copiado" : "Copiar código"}</button></div>
                    <p className="text-[11.5px] text-stone">Válido até {new Date(pixCharge.expiresAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. O site será liberado após a confirmação do pagamento.</p>
                    <div className="flex flex-wrap gap-2"><button onClick={() => void cancelPix()} disabled={sending} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-[12.5px] font-semibold disabled:opacity-50">{sending ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />} Cancelar este Pix</button><a href={whatsappLink(props.supportWhatsapp, waMsg)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[12px] font-semibold text-stone">Precisa de ajuda?</a></div>
                  </div>
                </div>
                {errorMsg && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-700">{errorMsg}</p>}
              </div>
            ) : (
              <div className="mt-6 grid gap-4">
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1.5">
                  <button type="button" disabled={!cardAvailable} onClick={() => setMethod("card")} className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-[13px] font-semibold transition ${method === "card" ? "bg-white text-ink shadow-sm" : "text-stone"} disabled:cursor-not-allowed disabled:opacity-45`}><CreditCard className="size-4" /> Cartão automático</button>
                  <button type="button" disabled={!pixAvailable} onClick={() => setMethod("pix")} className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-[13px] font-semibold transition ${method === "pix" ? "bg-white text-ink shadow-sm" : "text-stone"} disabled:cursor-not-allowed disabled:opacity-45`}><QrCode className="size-4" /> Pix</button>
                </div>

                <div className="rounded-2xl bg-lime/35 px-4 py-3 text-[12.5px] leading-relaxed text-ink">
                  {method === "card" ? "No cartão, a cobrança de " : "No Pix, você paga agora e faz uma nova transferência a cada mês — o Pix Automático não está disponível para esta assinatura no Mercado Pago. "}
                  {method === "card" && <><strong>{brl(discountedAmount)}</strong> é recorrente automaticamente. Cancele a assinatura quando quiser pelo painel.</>}
                </div>

                <div className="grid gap-2 rounded-2xl border border-ink/10 bg-white p-4">
                  <label className="text-[12px] font-semibold text-stone">Token promocional (opcional)</label>
                  {promo ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[12.5px] text-emerald-900">
                      <span><strong>{promo.code}</strong> · {promo.discountPercent}% OFF por {promo.months} {promo.months === 1 ? "mês" : "meses"} · agora {brl(promo.amount)}</span>
                      <button type="button" onClick={() => void removePromo()} disabled={promoBusy} aria-label="Remover token" className="rounded-full p-1.5 hover:bg-emerald-100"><X className="size-4" /></button>
                    </div>
                  ) : hasActivePromo ? (
                    <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-[12.5px] text-emerald-900">Promoção ativa: {activePromoPercent}% OFF pelos próximos {activePromoMonths} {activePromoMonths === 1 ? "pagamento" : "pagamentos"}. Valor atual: {brl(discountedAmount)}.</div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input value={promoInput} onChange={e => setPromoInput(e.target.value.toUpperCase())} placeholder="Digite seu token" className="field h-11 flex-1 font-mono uppercase tracking-wide" aria-label="Token promocional" />
                      <button type="button" onClick={() => void applyPromo()} disabled={promoBusy || !promoInput.trim()} className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 text-[12.5px] font-semibold disabled:opacity-50">{promoBusy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Aplicar</button>
                    </div>
                  )}
                </div>

                {method === "card" ? (
                  cardAvailable ? (
                    <form onSubmit={submitCard} className="grid gap-4">
                      {testMode && <div className="rounded-2xl bg-sky-50 px-4 py-3 text-[13px] text-sky-900 ring-1 ring-sky-600/15">Modo de teste do Mercado Pago ativo. Use um cartão de teste, ex.: 5031 4332 1540 6351 · 11/30 · CVV 123.</div>}
                      <Field label="E-mail do pagador" value={form.email} onChange={v => set("email", v)} type="email" autoComplete="email" placeholder="voce@email.com" />
                      <Field label="Nome impresso no cartão" value={form.cardholderName} onChange={v => set("cardholderName", v.toUpperCase())} autoComplete="cc-name" placeholder="MARIA S SILVA" />
                      <Field label="CPF do titular" value={formatCpf(form.cpf)} onChange={v => set("cpf", v)} inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" />
                      <Field label="Número do cartão" value={form.cardNumber} onChange={v => set("cardNumber", formatCardNumber(v))} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" icon={<CreditCard className="size-4" />} />
                      <div className="grid grid-cols-2 gap-3"><Field label="Validade" value={form.expiry} onChange={v => set("expiry", formatExpiry(v))} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" /><Field label="CVV" value={form.cvv} onChange={v => set("cvv", onlyDigits(v).slice(0, 4))} inputMode="numeric" autoComplete="cc-csc" placeholder="123" /></div>
                      <p className="text-[12px] leading-relaxed text-stone">Ao assinar, você autoriza a cobrança mensal de {brl(discountedAmount)} a partir de {nextDate.toLocaleDateString("pt-BR")} (todo dia {chargeDay}). Os dados do cartão são enviados diretamente para tokenização e não ficam salvos no site.</p>
                      {errorMsg && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13.5px] text-red-700 ring-1 ring-red-600/15">{errorMsg}</p>}
                      <button type="submit" disabled={sending} className="mt-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-4 text-[15.5px] font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-70">{sending ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-4" />}{sending ? "Processando com segurança..." : `Assinar por ${brl(discountedAmount)}/mês`}</button>
                    </form>
                  ) : <div className="rounded-2xl bg-amber-50 p-4 text-[13px] text-amber-900">O pagamento com cartão está em configuração. Você pode escolher Pix ou falar com o suporte.</div>
                ) : (
                  <div className="grid gap-4">
                    <Field label="E-mail do pagador" value={form.email} onChange={v => set("email", v)} type="email" autoComplete="email" placeholder="voce@email.com" />
                    <div className="rounded-2xl border border-emerald-700/10 bg-emerald-50/60 p-4 text-[12.5px] leading-relaxed text-emerald-950"><strong>Pagamento Pix dentro do site.</strong> O QR e o código copia-e-cola aparecem aqui. A cobrança vence em 30 minutos; enquanto estiver pendente, esta tela fica aberta até você pagar ou cancelar.</div>
                    {errorMsg && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13.5px] text-red-700 ring-1 ring-red-600/15">{errorMsg}</p>}
                    <button type="button" onClick={() => void createPix()} disabled={sending || resumingPix} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-4 text-[15px] font-semibold text-paper disabled:opacity-70">{sending || resumingPix ? <Loader2 className="size-5 animate-spin" /> : <QrCode className="size-4" />}{resumingPix ? "Verificando Pix pendente..." : sending ? "Gerando seu Pix..." : `Gerar Pix de ${brl(discountedAmount)}`}</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <aside className="order-1 lg:order-2">
          <div className="panel-card p-5 sm:p-6 lg:sticky lg:top-24">
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">Resumo</div>
            <div className="mt-4 flex items-center justify-between gap-3"><div className="min-w-0"><div className="truncate text-[16px] font-semibold">{props.nicheName}</div><div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-stone"><span className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: props.paletteSwatch }} /> Cor {props.paletteLabel}</div></div><span className="rounded-full bg-lime px-2.5 py-1 text-[11.5px] font-semibold">Mensal</span></div>
            <div className="mt-5 flex items-end justify-between border-t border-ink/10 pt-4"><span className="text-[13.5px] text-stone">{appliedPercent ? `${appliedPercent}% OFF agora` : "Valor mensal"}</span><div className="text-right"><span className="font-display text-[34px] leading-none">{brl(discountedAmount)}</span>{appliedPercent > 0 && <div className="mt-1 text-[11px] text-stone line-through">{brl(props.amount)}</div>}</div></div>
            {promo && <p className="mt-2 text-right text-[11.5px] font-medium text-emerald-800">Desconto por {promo.months} {promo.months === 1 ? "mês" : "meses"}</p>}
            <ul className="mt-5 grid gap-2.5 text-[13.5px] text-stone">
              <li className="flex items-center gap-2"><CalendarClock className="size-4 shrink-0" /> Próximo vencimento: {nextDate.toLocaleDateString("pt-BR")}</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-4 shrink-0" /> Cartão: automático e cancelável. Pix: renovação manual.</li>
              <li className="flex items-center gap-2"><CreditCard className="size-4 shrink-0" /> Em caso de atraso, o site pode sair do ar; seu conteúdo permanece salvo.</li>
            </ul>
            {!props.checkoutEnabled && !notConfigured && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-[12px] text-amber-900">Os pagamentos estão temporariamente pausados.</p>}
          </div>
        </aside>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", inputMode, autoComplete, icon }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; inputMode?: "numeric" | "tel" | "text"; autoComplete?: string; icon?: React.ReactNode;
}) {
  return <label className="grid gap-1.5"><span className="text-[12.5px] font-medium text-stone">{label}</span><span className="relative"><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} type={type} inputMode={inputMode} autoComplete={autoComplete} className="field pr-10" />{icon && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-stone">{icon}</span>}</span></label>;
}
