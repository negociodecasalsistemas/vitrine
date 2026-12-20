import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { useParams } from "wouter";
import { Clock, CreditCard, LayoutDashboard, Loader2, Pencil, Power, ShieldAlert } from "lucide-react";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById, type Palette } from "@/data/palettes";
import DemoSite from "@/components/demo/DemoSite";
import NotFound from "./NotFound";
import { computeStatus, isLive, subscribeSite, subscribeSiteImages, type Site } from "@/lib/db";
import { assetResolver } from "@shared/siteContent";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import { fmtDate, whatsappLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/demo/DemoSite";
import { StatusPill } from "@/components/panel";

type State = "loading" | "ready" | "missing" | "denied" | "error";

export default function SitePage() {
  const { id = "" } = useParams<{ id: string }>();
  const { user, isAdmin, loading: authLoading } = useFirebaseAuth();
  const { config } = usePublicConfig();
  const [site, setSite] = useState<Site | null>(null);
  const [state, setState] = useState<State>("loading");
  const [images, setImages] = useState<Record<string, string>>({});

  useEffect(() => {
    setState("loading");
    const unsub = subscribeSite(id, (s, err) => {
      if (s) {
        setSite(s);
        setState("ready");
      } else if (err) {
        setState(err.code === "permission-denied" ? "denied" : "error");
      } else {
        setState("missing");
      }
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!site) return;
    return subscribeSiteImages(site.id, setImages);
  }, [site?.id]);

  const niche = site ? nicheBySlug(site.nicheSlug) : undefined;
  const palette: Palette | null = site ? paletteById(isPaletteId(site.palette) ? site.palette : niche?.defaultColor) : null;
  const isOwner = !!site && !!user && (site.ownerUid === user.uid || (!!user.email && site.ownerEmail === user.email.toLowerCase()));
  const resolve = useMemo(() => assetResolver(images), [images]);
  const live = site ? isLive(site) : false;
  const status = site ? computeStatus(site) : null;

  useEffect(() => {
    if (!site || !niche) return;
    document.title = site.content?.seoTitle || site.content?.brandName || niche.brand.name;
    const desc = site.content?.seoDescription;
    if (desc) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "description");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", desc);
    }
  }, [site?.id, niche?.slug]);

  if (state === "loading" || (state === "ready" && site && authLoading && !live)) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  }
  if (state === "missing") return <NotFound />;
  if (state === "error") return <Offline kind="error" support={config.supportWhatsapp} />;
  if (state === "denied" || !site || !niche || !palette) {
    // Sem permissão de leitura = site fora do ar (vencido/cancelado/suspenso).
    return <Offline kind="offline" support={config.supportWhatsapp} brand={config.brandName} />;
  }

  const canPreview = live || isOwner || isAdmin;
  if (!canPreview) return <Offline kind="offline" support={config.supportWhatsapp} brand={config.brandName} name={site.businessName} />;

  return (
    <div className="relative min-h-screen">
      <DemoSite
        niche={niche}
        palette={palette}
        whatsapp={site.whatsapp || site.content?.contact?.whatsapp}
        content={site.content}
        productId={undefined}
        resolve={resolve}
        linkBase={`/s/${site.id}`}
      />

      {/* Aviso para o dono/admin quando o site está fora do ar */}
      {!live && status && (isOwner || isAdmin) && <OfflineBanner site={site} status={status} amount={site.subscription?.amount || config.price} isOwner={isOwner} />}

      {/* Barra flutuante exclusiva do dono (e do administrador) */}
      {(isOwner || isAdmin) && <OwnerToolbar site={site} isAdmin={isAdmin && !isOwner} />}
    </div>
  );
}

function OwnerToolbar({ site, isAdmin }: { site: Site; isAdmin: boolean }) {
  const status = computeStatus(site);
  return (
    <div className="fixed bottom-[5.25rem] left-3 z-[70] flex max-w-[calc(100vw-5.5rem)] items-center gap-2 rounded-full bg-white/95 p-1.5 pl-3 shadow-xl shadow-black/20 ring-1 ring-black/10 backdrop-blur sm:bottom-4 sm:left-4 md:bottom-4">
      <span className="hidden items-center gap-2 sm:flex">
        <StatusPill status={status} />
        <span className="max-w-[150px] truncate text-[12px] text-stone">{isAdmin ? "Acesso do administrador" : "Só você vê isto"}</span>
      </span>
      <Link
        href={`/painel/${site.id}`}
        className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-paper transition hover:bg-ink/90"
      >
        {isAdmin ? <ShieldAlert className="size-4" /> : <Pencil className="size-4" />}
        Editar site
      </Link>
      <Link
        href={isAdmin ? "/admin" : "/painel"}
        aria-label="Painel"
        className="grid size-10 place-items-center rounded-full border border-ink/10 bg-white hover:bg-paper"
      >
        <LayoutDashboard className="size-4" />
      </Link>
    </div>
  );
}

function OfflineBanner({ site, status, amount, isOwner }: { site: Site; status: ReturnType<typeof computeStatus>; amount: number; isOwner: boolean }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const due = site.subscription?.nextPaymentDate;
  const messages: Record<string, string> = {
    pending: "Seu site fica no ar automaticamente após a confirmação do primeiro pagamento.",
    expired: `Seu site está fora do ar porque a mensalidade de ${fmtDate(due)} não foi paga. Os dados estão salvos: pague novamente para voltar ao ar.`,
    unpaid: `Aguardando pagamento da mensalidade de ${fmtDate(due)}.`,
    canceled: "Sua assinatura foi cancelada. O site fica offline, mas todos os seus dados foram mantidos.",
    blocked: "Seu site foi suspenso temporariamente pela equipe de suporte.",
  };
  return (
    <div className="fixed inset-x-0 top-0 z-[75] bg-ink px-4 py-3 text-paper sm:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-lime" />
          <p className="text-[13.5px] leading-relaxed">
            <strong>Visualização interna:</strong> os visitantes estão vendo uma tela de "site indisponível". {messages[status] ?? ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isOwner && status !== "blocked" && status !== "canceled" && (
            <Link
              href={`/pagamento/${site.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-lime px-4 py-2 text-[13px] font-semibold text-ink"
            >
              <CreditCard className="size-4" /> Pagar {amount ? `R$ ${amount.toFixed(0)}` : ""}
            </Link>
          )}
          <button onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-[13px] text-paper/70 hover:text-paper">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

function Offline({ kind, support, brand, name }: { kind: "offline" | "error"; support: string; brand?: string; name?: string }) {
  useEffect(() => {
    document.title = kind === "offline" ? "Site temporariamente indisponível" : "Não foi possível carregar";
  }, [kind]);
  const msg =
    kind === "offline"
      ? `Este site está temporariamente indisponível. Se ele é seu, entre em "Acessar meu negócio" para regularizar a mensalidade e voltar ao ar.`
      : "Não foi possível carregar este site agora. Tente novamente em instantes.";
  return (
    <div className="grid min-h-screen place-items-center bg-paper paper-grid px-5 text-ink">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-paper">
          {kind === "offline" ? <Power className="size-6" /> : <Clock className="size-6" />}
        </span>
        <h1 className="mt-6 font-display text-[40px] leading-none">{kind === "offline" ? "Site indisponível" : "Ops, algo deu errado"}</h1>
        {name && <p className="mt-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-stone">{name}</p>}
        <p className="mt-4 text-[15px] leading-relaxed text-stone">{msg}</p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/meu-negocio" className="rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">
            Acessar meu negócio
          </Link>
          {support && (
            <a
              href={whatsappLink(support, `Olá! O site${name ? ` ${name}` : ""} está fora do ar e preciso de ajuda.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 bg-white px-5 py-3 text-[14px] font-semibold"
            >
              <WhatsAppIcon className="size-4 text-[#25D366]" /> Falar com o suporte
            </a>
          )}
        </div>
        {brand && <p className="mt-10 text-[12.5px] text-stone/80">Powered by {brand}</p>}
      </div>
    </div>
  );
}
