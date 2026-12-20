import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { Check, Clock, Copy, CreditCard, ExternalLink, Link2, Loader2, Lock, Paintbrush, Rocket, Settings2, Sparkles, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import { computeStatus, isLive, subscribeSite, type Site } from "@/lib/db";
import { brl, fmtDate, whatsappLink } from "@/lib/format";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import { Wordmark } from "@/components/Brand";
import { WhatsAppIcon } from "@/components/demo/DemoSite";
import { StatusPill } from "@/components/panel";
import { sitePath } from "@/lib/siteRoutes";
import NotFound from "./NotFound";

export default function Pedido() {
  const { id = "" } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useFirebaseAuth();
  const { config } = usePublicConfig();
  const [site, setSite] = useState<Site | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [denied, setDenied] = useState(false);
  const [copied, setCopied] = useState(false);
  const isNew = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("novo") === "1";

  useEffect(() => {
    document.title = "Pedido · Vitrion Sites";
    window.scrollTo(0, 0);
    return subscribeSite(id, (s, err) => {
      setLoaded(true);
      if (s) setSite(s);
      else if (err?.code === "permission-denied") setDenied(true);
    });
  }, [id]);

  const niche = site ? nicheBySlug(site.nicheSlug) : undefined;
  const pal = site && niche ? paletteById(isPaletteId(site.palette) ? site.palette : niche.defaultColor) : null;
  const isOwner = !!site && !!user && (site.ownerUid === user.uid || (!!user.email && site.ownerEmail === user.email.toLowerCase()));

  if (!loaded || authLoading || denied)
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  if (!site || !niche || !pal) return <NotFound />;

  if (!user || !isOwner) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid px-5 text-center">
        <div className="max-w-md">
          <Lock className="mx-auto size-7" />
          <h1 className="mt-4 font-display text-[40px] leading-none">Pedido protegido</h1>
          <p className="mt-3 text-stone">Entre com a conta usada na compra para ver este pedido.</p>
          <Link href={`/meu-negocio?voltar=${encodeURIComponent(`/pedido/${site.id}`)}`} className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">
            Entrar
          </Link>
        </div>
      </div>
    );
  }

  const live = isLive(site);
  const status = computeStatus(site);
  const firstName = (user.displayName || site.ownerName || user.email || "").split(/[@ ]/)[0];
  const link = `${window.location.origin}/s/${site.id}`;
  const personalized = site.content && Object.keys(site.content).length > 1;
  const paid = !!site.subscription?.lastPaymentAt || site.subscription?.status === "manual" || !!site.subscription?.mpPreapprovalId;
  const support = whatsappLink(config.supportWhatsapp, `Olá! Sou ${firstName} e preciso de ajuda com o meu site (pedido ${site.id}).`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const steps = [
    { icon: Wallet, title: "Pagamento", desc: paid ? "Assinatura ativa" : "Aguardando pagamento", state: paid ? "done" : "active" },
    { icon: Rocket, title: "Site no ar", desc: live ? "Link exclusivo pronto" : "Entra no ar após o pagamento", state: live ? "done" : paid ? "active" : "todo" },
    { icon: Paintbrush, title: "Personalização", desc: personalized ? "Feita por você" : "Edite no seu painel", state: personalized ? "done" : "active" },
    { icon: CreditCard, title: "Próxima cobrança", desc: site.subscription?.nextPaymentDate ? fmtDate(site.subscription.nextPaymentDate) : "—", state: "todo" },
  ] as const;

  return (
    <div className="min-h-screen bg-paper paper-grid">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between px-4 sm:h-16 sm:px-6">
          <Link href="/">
            <Wordmark />
          </Link>
          <Link href="/meu-negocio" className="inline-flex items-center gap-2 text-[13.5px] font-medium text-stone hover:text-ink">
            <Settings2 className="size-4" /> Meu painel
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 sm:py-16">
        <div className="animate-fade-up">
          <span className={`grid size-14 place-items-center rounded-2xl ${live ? "bg-lime" : "bg-ink text-paper"}`}>
            {live ? <Check className="size-7" strokeWidth={2.5} /> : <Clock className="size-7" />}
          </span>
          <h1 className="mt-6 font-display text-[40px] leading-[0.98] sm:text-[64px]">
            {live ? (
              <>
                {isNew ? "Pagamento aprovado" : "Pedido recebido"}
                {firstName ? (
                  <>
                    , <em>{firstName}</em>
                  </>
                ) : null}
                .
              </>
            ) : (
              <>
                Falta só o <em>pagamento</em>.
              </>
            )}
          </h1>
          <p className="mt-4 max-w-xl text-[15.5px] text-stone sm:text-[17px]">
            {live ? (
              <>
                Seu site de {niche.shortName.toLowerCase()} está no ar na cor <strong className="text-ink">{pal.label}</strong>, vinculado à sua conta.
              </>
            ) : (
              <>Seu site {niche.shortName.toLowerCase()} já está salvo e pode ser editado. Ele entra no ar automaticamente após a confirmação do pagamento.</>
            )}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-5 lg:grid-cols-[1.3fr_1fr]">
          <section className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-paper sm:p-10">
            <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border-[36px] border-lime/15" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-paper/50">
                <Lock className="size-3.5" /> Área exclusiva
              </div>
              <StatusPill status={status} />
            </div>
            <h2 className="mt-4 font-display text-[30px] leading-tight sm:text-[36px]">Seu link exclusivo</h2>
            <div className="mt-5 flex items-center gap-2 truncate rounded-2xl bg-white/10 px-4 py-3.5 font-mono text-[13px] text-paper/90">
              <Link2 className="size-4 shrink-0 opacity-60" /> <span className="truncate">{link}</span>
            </div>
            <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap sm:gap-3">
              {!live ? (
                <Link
                  href={`/pagamento/${site.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-6 py-3.5 text-[15px] font-semibold text-ink"
                >
                  <CreditCard className="size-4" /> Pagar {brl(site.subscription?.amount || config.price)}/mês
                </Link>
              ) : (
                <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-lime px-6 py-3.5 text-[15px] font-semibold text-ink">
                  Abrir meu site <ExternalLink className="size-4" />
                </a>
              )}
              <Link href={`/painel/${site.id}`} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-semibold text-paper transition hover:bg-white/10">
                <Paintbrush className="size-4" /> Editar site
              </Link>
              <button onClick={copy} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-semibold text-paper transition hover:bg-white/10">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copiado" : "Copiar link"}
              </button>
            </div>
            <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-paper/70">
              No seu site aparece um botão <strong className="text-paper">Editar site</strong> só quando você está logado. Por ele você altera textos, imagens, serviços, preços e a cor.
            </p>
          </section>

          <section className="panel-card p-6 sm:p-8">
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">Resumo da assinatura</div>
            <div className="mt-5 flex items-center justify-between gap-4 border-b border-ink/10 pb-5">
              <div className="min-w-0">
                <div className="truncate text-[16px] font-semibold">{site.businessName || niche.name}</div>
                <div className="mt-1 text-[13px] text-stone">{niche.name}</div>
              </div>
              <span className="size-9 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: pal.swatch }} />
            </div>
            <div className="mt-5 flex items-end justify-between">
              <span className="text-[13.5px] text-stone">Mensalidade</span>
              <span className="font-display text-[34px] leading-none">{brl(site.subscription?.amount || config.price)}</span>
            </div>
            {site.subscription?.nextPaymentDate && (
              <div className="mt-4 flex items-center justify-between text-[13.5px]">
                <span className="text-stone">Próxima cobrança</span>
                <span className="font-semibold">{fmtDate(site.subscription.nextPaymentDate)}</span>
              </div>
            )}
            {site.subscription?.cancelRequestedAt && (
              <div className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-[12.5px] text-amber-900 ring-1 ring-amber-600/20">
                Cancelamento solicitado. O site fica no ar até {fmtDate(site.subscription.nextPaymentDate)} e não será renovado.
              </div>
            )}
            <a href={support} target="_blank" rel="noreferrer" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-ink/15 px-5 py-3.5 text-[14.5px] font-semibold transition hover:bg-paper">
              <WhatsAppIcon className="size-4 text-[#25D366]" /> Falar com o suporte
            </a>
          </section>
        </div>

        <section className="panel-card mt-4 p-6 sm:mt-5 sm:p-10">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">Acompanhe seu pedido</div>
          <ol className="mt-6 grid gap-6 sm:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="relative">
                <div
                  className={`grid size-12 place-items-center rounded-2xl ${
                    s.state === "done" ? "bg-ink text-paper" : s.state === "active" ? "bg-lime text-ink" : "bg-paper text-stone ring-1 ring-ink/10"
                  }`}
                >
                  {s.state === "done" ? <Check className="size-5" /> : <s.icon className="size-5" />}
                </div>
                <div className="mt-4 text-[15px] font-semibold">
                  {i + 1}. {s.title}
                </div>
                <div className="mt-1 text-[13px] text-stone">{s.desc}</div>
                {s.state === "active" && (
                  <span className="mt-3 block h-1 w-16 overflow-hidden rounded-full bg-ink/10">
                    <span className="block h-full w-1/2 animate-pulse rounded-full bg-ink" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="rounded-full border border-ink/15 bg-white px-5 py-3 text-[14px] font-semibold">
            Ver outros modelos
          </Link>
          <Link href={sitePath(niche.slug)} className="inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-[14px] font-medium text-stone hover:text-ink">
            <Sparkles className="size-4" /> Rever demonstração
          </Link>
        </div>
      </main>
    </div>
  );
}
