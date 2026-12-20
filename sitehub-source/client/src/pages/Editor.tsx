import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Contact,
  ExternalLink,
  Eye,
  GalleryHorizontalEnd,
  Hash,
  Home,
  Layers,
  Loader2,
  Megaphone,
  Monitor,
  Palette as PaletteIcon,
  PanelsTopLeft,
  Quote,
  Save,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Route,
  EyeOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { subscribeSite, subscribeSiteImages, saveSiteContent, computeStatus, type Site } from "@/lib/db";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import type { PaletteId } from "@/data/types";
import { assetResolver, type SiteContent } from "@shared/siteContent";
import { cleanContent, draftFromNiche, referencedAssets } from "@/lib/siteDraft";
import { sitePath } from "@/lib/siteRoutes";
import { cn } from "@/lib/utils";
import DemoSite from "@/components/demo/DemoSite";
import { StatusPill } from "@/components/panel";
import NotFound from "./NotFound";
import {
  AppearancePanel,
  ContactPanel,
  CtaPanel,
  FaqPanel,
  GalleryPanel,
  GeneralPanel,
  HeroPanel,
  OfferingsPanel,
  PortfolioPanel,
  ServicesPanel,
  StatsPanel,
  StepsPanel,
  WhyPanel,
  TestimonialsPanel,
  VisibilityPanel,
  type DraftProps,
} from "@/components/editor/panels";
import type { AssetDraft } from "@/components/editor/ImagePicker";

type TabKey = "general" | "hero" | "stats" | "services" | "offerings" | "why" | "steps" | "gallery" | "portfolio" | "testimonials" | "faq" | "cta" | "contact" | "appearance" | "visibility";

const TABS: { key: TabKey; label: string; icon: typeof Home; group: "Conteúdo" | "Design" }[] = [
  { key: "general", label: "Marca e contato", icon: Sparkles, group: "Conteúdo" },
  { key: "hero", label: "Primeira tela", icon: Home, group: "Conteúdo" },
  { key: "stats", label: "Números", icon: Hash, group: "Conteúdo" },
  { key: "services", label: "Serviços", icon: Layers, group: "Conteúdo" },
  { key: "offerings", label: "Valores / Produtos", icon: Tag, group: "Conteúdo" },
  { key: "why", label: "Sobre", icon: BadgeCheck, group: "Conteúdo" },
  { key: "steps", label: "Como funciona", icon: Route, group: "Conteúdo" },
  { key: "gallery", label: "Galeria", icon: GalleryHorizontalEnd, group: "Conteúdo" },
  { key: "portfolio", label: "Portfólio", icon: PanelsTopLeft, group: "Conteúdo" },
  { key: "testimonials", label: "Depoimentos", icon: Quote, group: "Conteúdo" },
  { key: "faq", label: "Dúvidas", icon: Star, group: "Conteúdo" },
  { key: "cta", label: "Chamada final", icon: Megaphone, group: "Conteúdo" },
  { key: "contact", label: "Endereço", icon: Contact, group: "Conteúdo" },
  { key: "appearance", label: "Cor e logo", icon: PaletteIcon, group: "Design" },
  { key: "visibility", label: "Seções visíveis", icon: EyeOff, group: "Design" },
];

function setByPath(obj: any, path: string, value: unknown) {
  const keys = path.split(".");
  const clone = structuredClone(obj);
  let cur = clone;
  keys.slice(0, -1).forEach(k => {
    if (cur[k] === undefined || cur[k] === null) cur[k] = {};
    cur = cur[k];
  });
  cur[keys[keys.length - 1]] = value;
  return clone;
}

export default function Editor() {
  const { id = "" } = useParams<{ id: string }>();
  const { user, isAdmin, loading: authLoading } = useFirebaseAuth();
  const [site, setSite] = useState<Site | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [images, setImages] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [assets, setAssets] = useState<Record<string, AssetDraft | null>>({});
  const [palette, setPalette] = useState<PaletteId>("azul");
  const [whatsapp, setWhatsapp] = useState("");
  const [tab, setTab] = useState<TabKey>("general");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    document.title = "Editar site · Vitrion Sites";
    return subscribeSite(id, s => {
      setSite(s);
      setLoaded(true);
    });
  }, [id]);

  useEffect(() => {
    if (!site) return;
    return subscribeSiteImages(site.id, setImages);
  }, [site?.id]);

  const niche = site ? nicheBySlug(site.nicheSlug) : undefined;
  const isOwner = !!site && !!user && (site.ownerUid === user.uid || (!!user.email && site.ownerEmail === user.email.toLowerCase()));
  const allowed = isOwner || isAdmin;

  // Inicializa o rascunho uma única vez
  useEffect(() => {
    if (!site || !niche || initialized.current) return;
    initialized.current = true;
    setDraft(draftFromNiche(niche, site.content));
    setPalette(isPaletteId(site.palette) ? site.palette : niche.defaultColor);
    setWhatsapp(site.whatsapp || site.content?.contact?.whatsapp || "");
  }, [site?.id, niche?.slug]);

  const previewAssets = useMemo(() => {
    const out: Record<string, string> = { ...images };
    for (const [k, v] of Object.entries(assets)) {
      if (v) out[k] = v.data;
      else delete out[k];
    }
    return out;
  }, [images, assets]);
  const resolve = useMemo(() => assetResolver(previewAssets), [previewAssets]);

  const suggestions = useMemo(() => (niche ? Array.from(new Set([niche.image, ...niche.gallery, ...(niche.portfolio ?? [])])).filter(Boolean) : []), [niche?.slug]);

  const markDirty = useCallback(() => setDirty(true), []);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const update = useCallback(
    (patch: Partial<SiteContent>) => {
      setDraft(d => (d ? { ...d, ...patch } : d));
      markDirty();
    },
    [markDirty],
  );

  const setImage = useCallback(
    (path: string, ref: string | undefined, asset?: AssetDraft) => {
      setDraft(d => {
        if (!d) return d;
        const next = setByPath(d, path, ref) as SiteContent;
        if (path === "gallery" || path.startsWith("gallery.")) {
          // remoção de foto da galeria
          const m = /^gallery\.(\d+)$/.exec(path);
          if (m && ref === undefined) next.gallery = (next.gallery ?? []).filter((_, i) => i !== Number(m[1]));
        }
        if (path.startsWith("portfolio.images.") && ref === undefined) {
          const m = /^portfolio\.images\.(\d+)$/.exec(path);
          if (m) next.portfolio = { ...next.portfolio, images: (next.portfolio?.images ?? []).filter((_, i) => i !== Number(m[1])) };
        }
        return next;
      });
      if (asset) setAssets(a => ({ ...a, [asset.key]: asset }));
      markDirty();
    },
    [markDirty],
  );

  const save = useCallback(async () => {
    if (!site || !draft || saving) return;
    setSaving(true);
    try {
      const content = cleanContent(draft);
      const referenced = referencedAssets(content);
      const out: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(assets)) {
        if (v && referenced.has(k)) out[k] = v.data;
        else if (!referenced.has(k)) out[k] = null;
      }
      for (const k of Object.keys(images)) {
        if (!referenced.has(k) && !(k in out)) out[k] = null;
      }
      await saveSiteContent(
        site.id,
        { palette, whatsapp, businessName: content.brandName, content },
        out,
        isAdmin && !isOwner ? "admin" : "owner",
      );
      setAssets(a => {
        const next = { ...a };
        Object.keys(next).forEach(k => {
          if (next[k]) delete next[k];
        });
        return next;
      });
      setDirty(false);
      setSavedAt(new Date());
      toast.success("Alterações publicadas!");
    } catch (err) {
      console.error(err);
      const msg = (err as { code?: string })?.code === "permission-denied" ? "Sem permissão para salvar. Entre com a conta dona do site." : "Não foi possível salvar agora. Tente novamente.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [site, draft, saving, assets, images, palette, whatsapp, isAdmin, isOwner]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  if (!loaded || authLoading)
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  if (!site) return <NotFound />;
  if (!niche) return <NotFound />;

  if (!allowed) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid px-5 text-center">
        <div className="max-w-md">
          <ShieldAlert className="mx-auto size-7" />
          <h1 className="mt-4 font-display text-[40px] leading-none">Editor protegido</h1>
          <p className="mt-3 text-stone">Entre com a conta dona deste site para editar.</p>
          <Link href={`/meu-negocio?voltar=${encodeURIComponent(`/painel/${site.id}`)}`} className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">
            Entrar
          </Link>
        </div>
      </div>
    );
  }

  const paletteObj = paletteById(palette);
  const status = computeStatus(site);
  const availableTabs = TABS.filter(t => t.key !== "offerings" || !!niche.offerings);
  const props: DraftProps = {
    d: draft ?? {},
    update,
    niche,
    resolve,
    setImage,
    whatsapp,
    setWhatsapp: v => {
      setWhatsapp(v);
      markDirty();
    },
    palette,
    setPalette: v => {
      setPalette(v);
      markDirty();
    },
    suggestions,
  };

  const Panel = () =>
    !draft ? null : (
      <>
        {tab === "general" && <GeneralPanel {...props} />}
        {tab === "hero" && <HeroPanel {...props} />}
        {tab === "stats" && <StatsPanel {...props} />}
        {tab === "services" && <ServicesPanel {...props} />}
        {tab === "offerings" && <OfferingsPanel {...props} />}
        {tab === "why" && <WhyPanel {...props} />}
        {tab === "steps" && <StepsPanel {...props} />}
        {tab === "gallery" && <GalleryPanel {...props} />}
        {tab === "portfolio" && <PortfolioPanel {...props} />}
        {tab === "testimonials" && <TestimonialsPanel {...props} />}
        {tab === "faq" && <FaqPanel {...props} />}
        {tab === "cta" && <CtaPanel {...props} />}
        {tab === "contact" && <ContactPanel {...props} />}
        {tab === "appearance" && <AppearancePanel {...props} />}
        {tab === "visibility" && <VisibilityPanel {...props} />}
      </>
    );

  const currentTab = availableTabs.find(t => t.key === tab) ?? availableTabs[0];

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 sm:h-16 sm:px-6">
          <Link
            href={isAdmin && !isOwner ? "/admin" : "/meu-negocio"}
            onClick={e => {
              if (dirty && !confirm("Sair sem salvar as alterações?")) e.preventDefault();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-[13px] font-medium text-stone hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">{isAdmin && !isOwner ? "Painel Vitrion" : "Meu painel"}</span>
          </Link>
          <div className="min-w-0 flex-1 border-l border-ink/10 pl-3">
            <div className="flex items-center gap-2">
              <span className="truncate text-[14px] font-semibold">{draft?.brandName || site.businessName || niche.brand.name}</span>
              <StatusPill status={status} className="hidden sm:inline-flex" />
            </div>
            <div className="truncate text-[11.5px] text-stone">
              {niche.name} · {paletteObj.label}
              {isAdmin && !isOwner && <span className="ml-1 font-semibold text-red-700">· modo administrador</span>}
            </div>
          </div>
          <a href={`/s/${site.id}`} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-[12.5px] font-semibold md:inline-flex">
            <ExternalLink className="size-3.5" /> Ver site
          </a>
          <button onClick={() => setPreviewOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-[12.5px] font-semibold xl:hidden">
            <Eye className="size-3.5" /> Prévia
          </button>
          <button
            onClick={() => void save()}
            disabled={saving || !dirty}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition sm:px-5",
              dirty ? "bg-ink text-paper shadow-lg" : "bg-ink/10 text-stone",
            )}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : dirty ? <Save className="size-4" /> : <Check className="size-4" />}
            <span className="hidden sm:inline">{saving ? "Salvando..." : dirty ? "Publicar" : savedAt ? "Publicado" : "Salvar"}</span>
          </button>
        </div>
        {/* Abas (mobile): faixa horizontal */}
        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2.5 lg:hidden">
          {availableTabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition",
                t.key === currentTab.key ? "bg-ink text-paper" : "bg-white text-stone ring-1 ring-ink/10",
              )}
            >
              <t.icon className="size-3.5" /> {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_minmax(380px,620px)]">
        {/* Navegação (desktop) */}
        <aside className="hidden border-r border-ink/10 px-4 py-6 lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
            {(["Conteúdo", "Design"] as const).map(group => (
              <div key={group} className="mb-5">
                <div className="mb-1.5 px-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-stone">{group}</div>
                {availableTabs
                  .filter(t => t.group === group)
                  .map(t => (
                    <button
                      key={t.key}
                      onClick={() => setTab(t.key)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] transition",
                        t.key === currentTab.key ? "bg-white font-semibold shadow-sm ring-1 ring-ink/10" : "text-stone hover:bg-white/60 hover:text-ink",
                      )}
                    >
                      <t.icon className="size-4" /> {t.label}
                    </button>
                  ))}
              </div>
            ))}
            <div className="rounded-2xl bg-ink p-4 text-paper">
              <p className="text-[12.5px] font-semibold">Dica</p>
              <p className="mt-1 text-[12px] leading-relaxed text-paper/70">
                As fotos são comprimidas e guardadas no seu site. Use fotos reais do seu trabalho: convertem mais.
              </p>
            </div>
          </div>
        </aside>

        {/* Formulário */}
        <main className="min-w-0 px-3 pb-32 pt-5 sm:px-6 sm:pt-8 lg:pb-12">
          <div key={currentTab.key} className="animate-fade-up mx-auto max-w-2xl lg:max-w-none xl:max-w-2xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-ink text-paper">
                <currentTab.icon className="size-5" />
              </span>
              <div>
                <h1 className="text-[20px] font-semibold leading-tight">{currentTab.label}</h1>
                <p className="text-[12.5px] text-stone">
                  {dirty ? "Alterações ainda não publicadas" : savedAt ? `Última publicação: ${savedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Tudo publicado"}
                </p>
              </div>
            </div>
            <Panel />
            <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-ink/10 pt-5">
              <TabNav current={currentTab.key} tabs={availableTabs} onPick={setTab} dir={-1} />
              <TabNav current={currentTab.key} tabs={availableTabs} onPick={setTab} dir={1} />
            </div>
          </div>
        </main>

        {/* Prévia (desktop grande) */}
        <aside className="hidden border-l border-ink/10 px-5 py-6 xl:block">
          <PreviewStage niche={niche} palette={paletteObj} content={draft} resolve={resolve} whatsapp={whatsapp} siteId={site.id} mode="desktop" />
        </aside>
      </div>

      {/* Barra fixa (mobile) */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 text-[12.5px] text-stone">
            {dirty ? <span className="font-semibold text-ink">Você tem alterações não publicadas</span> : savedAt ? "Tudo salvo ✓" : "Edite e toque em publicar"}
          </div>
          <button
            onClick={() => void save()}
            disabled={saving || !dirty}
            className={cn("inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold", dirty ? "bg-ink text-paper" : "bg-ink/10 text-stone")}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Publicar
          </button>
        </div>
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-ink/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3 text-paper">
            <span className="text-[13px] font-semibold">Prévia das alterações</span>
            <button onClick={() => setPreviewOpen(false)} className="grid size-10 place-items-center rounded-full bg-white/10">
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <PreviewStage niche={niche} palette={paletteObj} content={draft} resolve={resolve} whatsapp={whatsapp} siteId={site.id} mode="mobile" framed />
          </div>
        </div>
      )}
    </div>
  );
}

function TabNav<T extends { key: string; label: string }>({ current, tabs, onPick, dir }: { current: string; tabs: T[]; onPick: (k: any) => void; dir: -1 | 1 }) {
  const i = tabs.findIndex(t => t.key === current);
  const target = tabs[i + dir];
  if (!target) return <span />;
  return (
    <button onClick={() => onPick(target.key)} className={cn("rounded-full border border-ink/15 bg-white px-4 py-2 text-[13px] font-semibold", dir === 1 && "ml-auto")}>
      {dir === -1 ? "← " : ""}
      {target.label}
      {dir === 1 ? " →" : ""}
    </button>
  );
}

/** Prévia do site com escala responsiva. */
function PreviewStage({
  niche,
  palette,
  content,
  resolve,
  whatsapp,
  siteId,
  mode,
  framed,
}: {
  niche: ReturnType<typeof nicheBySlug> & {};
  palette: ReturnType<typeof paletteById>;
  content: SiteContent | null;
  resolve: ReturnType<typeof assetResolver>;
  whatsapp: string;
  siteId: string;
  mode: "desktop" | "mobile";
  framed?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const [h, setH] = useState(800);
  const width = mode === "desktop" ? 1280 : 390;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.scrollHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, content, palette.id]);

  return (
    <div className={cn(mode === "desktop" && "sticky top-24")}>
      {mode === "desktop" && (
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-stone">
            <Monitor className="size-3.5" /> Prévia ao vivo
          </span>
          <span className="flex items-center gap-1 text-[11px] text-stone">
            <Smartphone className="size-3" /> a versão celular está aberta no botão “Prévia”
          </span>
        </div>
      )}
      <div
        ref={box}
        className={cn("overflow-hidden rounded-[22px] border border-ink/15 bg-white shadow-[0_30px_60px_-30px_rgba(14,14,16,.4)]", mode === "desktop" && "max-h-[calc(100vh-10rem)] overflow-y-auto")}
      >
        <div style={{ height: h * scale }} className="relative">
          <div
            ref={inner}
            onClickCapture={e => {
              const a = (e.target as HTMLElement).closest("a,button");
              if (a && a.closest("[data-preview]")) {
                if (a.tagName === "A") e.preventDefault();
              }
            }}
            style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}
            className={cn("absolute left-0 top-0", mode === "mobile" && scale < 1 && "left-1/2 -translate-x-1/2")}
            data-preview
          >
            <DemoSite niche={niche as never} palette={palette} content={content} resolve={resolve} whatsapp={whatsapp} embedded={mode !== "mobile"} linkBase={sitePath(niche.slug)} />
          </div>
        </div>
      </div>
      {framed && <p className="mt-2 text-center text-[11.5px] text-paper/60">Site com {siteId} · escala reduzida</p>}
    </div>
  );
}
