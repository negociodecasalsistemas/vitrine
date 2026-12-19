import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Check, ExternalLink, Eye, ImageIcon, Loader2, Lock, RotateCcw, Save, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { goLogin } from "@/lib/login";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById, type Palette } from "@/data/palettes";
import type { PaletteId } from "@/data/types";
import { portfolioImages } from "@/data/portfolioPool";
import { imageUrl, type Niche } from "@/data/types";
import DemoThumb from "@/components/DemoThumb";
import PalettePicker from "@/components/PalettePicker";
import { Wordmark } from "@/components/Brand";
import type { SiteContent } from "@shared/siteContent";
import NotFound from "./NotFound";

type Form = {
  brandName: string;
  slogan: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroCta: string;
  whatsapp: string;
  city: string;
  address: string;
  hours: string;
  heroImage: string;
  portfolio: string[];
  services: { title: string; desc: string; meta: string }[];
};

const digits = (v: string) => v.replace(/\D/g, "");
const MAX_SERVICES = 6;

function initialForm(niche: Niche, content: SiteContent, whatsapp: string): Form {
  return {
    brandName: content.brandName ?? niche.brand.name,
    slogan: content.slogan ?? niche.brand.slogan,
    heroTitle: content.heroTitle ?? niche.hero.title,
    heroHighlight: content.heroHighlight ?? niche.hero.highlight,
    heroSubtitle: content.heroSubtitle ?? niche.hero.subtitle,
    heroCta: content.heroCta ?? niche.hero.cta,
    whatsapp,
    city: content.city ?? niche.contact.city,
    address: content.address ?? niche.contact.address,
    hours: content.hours ?? niche.contact.hours,
    heroImage: content.heroImage ?? niche.image,
    portfolio: (content.portfolio?.length ? content.portfolio : portfolioImages(niche)).slice(0, 8),
    services: niche.services.slice(0, MAX_SERVICES).map((s, i) => ({
      title: content.services?.[i]?.title ?? s.title,
      desc: content.services?.[i]?.desc ?? s.desc,
      meta: content.services?.[i]?.meta ?? s.meta ?? "",
    })),
  };
}

function toContent(f: Form): SiteContent {
  return {
    brandName: f.brandName,
    slogan: f.slogan,
    heroTitle: f.heroTitle,
    heroHighlight: f.heroHighlight,
    heroSubtitle: f.heroSubtitle,
    heroCta: f.heroCta,
    whatsapp: digits(f.whatsapp),
    city: f.city,
    address: f.address,
    hours: f.hours,
    heroImage: f.heroImage,
    portfolio: f.portfolio.filter(Boolean),
    services: f.services.map(s => ({ title: s.title, desc: s.desc, meta: s.meta || undefined })),
  };
}

export default function Editor() {
  const { id = "" } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const query = trpc.sites.get.useQuery({ id }, { enabled: !!user, retry: false });
  const niche = query.data ? nicheBySlug(query.data.nicheSlug) : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Editar site";
  }, []);

  if (authLoading || (user && query.isLoading)) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  }

  if (!user) {
    return (
      <Shell>
        <div className="mx-auto max-w-lg py-24 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-paper">
            <Lock className="size-6" />
          </span>
          <h1 className="mt-6 font-display text-[42px] leading-none">Área exclusiva do cliente</h1>
          <p className="mt-4 text-[16px] text-stone">Entre com a conta usada na compra para editar este site.</p>
          <button onClick={() => goLogin(`/painel/${id}`)} className="mt-7 rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-paper">
            Entrar
          </button>
        </div>
      </Shell>
    );
  }

  if (query.error || !query.data || !niche) return <NotFound />;

  if (!query.data.isOwner) {
    return (
      <Shell>
        <div className="mx-auto max-w-lg py-24 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-paper">
            <Lock className="size-6" />
          </span>
          <h1 className="mt-6 font-display text-[42px] leading-none">Acesso restrito</h1>
          <p className="mt-4 text-[16px] text-stone">
            O painel de administração deste site é visível apenas para a conta que fez a compra.
          </p>
          <Link href="/painel" className="mt-7 inline-block rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-paper">
            Ir para os meus sites
          </Link>
        </div>
      </Shell>
    );
  }

  return <EditorForm key={query.data.id + String(query.data.updatedAt)} site={query.data} niche={niche} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper paper-grid">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5">
          <Link href="/">
            <Wordmark />
          </Link>
          <Link href="/painel" className="inline-flex items-center gap-2 text-[14px] font-medium text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Meus sites
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  hint?: string;
}) {
  const cls =
    "w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-[14.5px] outline-none transition focus:border-ink";
  return (
    <label className="grid gap-1.5">
      <span className="text-[12.5px] font-medium text-stone">{label}</span>
      {multiline ? (
        <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3} className={cls} />
      ) : (
        <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cls} />
      )}
      {hint && <span className="text-[11.5px] text-stone/80">{hint}</span>}
    </label>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[26px] border border-ink/10 bg-paper/60 p-6">
      <h2 className="font-display text-[26px] leading-none">{title}</h2>
      {desc && <p className="mt-2 text-[13.5px] text-stone">{desc}</p>}
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
}

function ImagePicker({
  label,
  value,
  onChange,
  suggestions,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
}) {
  return (
    <div className="grid gap-2.5">
      <span className="text-[12.5px] font-medium text-stone">{label}</span>
      <div className="flex gap-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-ink/10">
          {value ? <img src={imageUrl(value, 200)} alt="" className="size-full object-cover" /> : null}
        </div>
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="Cole o link da imagem (URL)"
          className="min-w-0 flex-1 rounded-2xl border border-ink/10 bg-white px-4 text-[13.5px] outline-none focus:border-ink"
        />
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {suggestions.map(s => (
          <button
            type="button"
            key={s}
            onClick={() => onChange(s)}
            className={`relative size-14 shrink-0 overflow-hidden rounded-lg ring-2 transition ${s === value ? "ring-ink" : "ring-transparent hover:ring-ink/30"}`}
          >
            <img src={imageUrl(s, 200)} alt="" className="size-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

function EditorForm({
  site,
  niche,
}: {
  site: { id: string; palette: string; whatsapp: string; content: SiteContent };
  niche: Niche;
}) {
  const utils = trpc.useUtils();
  const [palette, setPalette] = useState<PaletteId>(isPaletteId(site.palette) ? site.palette : niche.defaultColor);
  const [form, setForm] = useState<Form>(() => initialForm(niche, site.content ?? {}, site.whatsapp));
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const update = trpc.sites.update.useMutation();

  const set = <K extends keyof Form>(key: K, v: Form[K]) => setForm(f => ({ ...f, [key]: v }));

  const draft = useMemo(() => toContent(form), [form]);
  const pal: Palette = paletteById(palette);
  const waValid = digits(form.whatsapp).length >= 10 && digits(form.whatsapp).length <= 15;

  const save = async () => {
    if (!waValid) return toast.error("Informe um WhatsApp válido com DDD (só números)");
    try {
      await update.mutateAsync({ id: site.id, palette, whatsapp: digits(form.whatsapp), content: draft });
      await Promise.all([utils.sites.get.invalidate({ id: site.id }), utils.sites.mine.invalidate()]);
      toast.success("Alterações salvas e publicadas no seu link");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar");
    }
  };

  const restore = () => {
    setForm(initialForm(niche, {}, site.whatsapp));
    toast("Campos restaurados para o modelo original. Clique em Salvar para publicar.");
  };

  const pool = portfolioImages(niche);
  const heroSuggestions = Array.from(new Set([niche.image, ...niche.gallery, ...pool]));

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-50 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <Link href="/painel" className="inline-flex items-center gap-2 rounded-full px-2 py-1.5 text-[14px] font-medium hover:bg-ink/5">
            <ArrowLeft className="size-4" /> <span className="hidden sm:inline">Meus sites</span>
          </Link>
          <div className="hidden h-6 w-px bg-ink/10 sm:block" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone">Painel · exclusivo da sua conta</div>
            <div className="truncate text-[15px] font-semibold leading-tight">Editar {form.brandName}</div>
          </div>
          <button
            onClick={restore}
            className="hidden items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-[13.5px] font-medium sm:inline-flex"
          >
            <RotateCcw className="size-3.5" /> Restaurar modelo
          </button>
          <a
            href={`/s/${site.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-[13.5px] font-medium"
          >
            <ExternalLink className="size-3.5" /> <span className="hidden sm:inline">Ver</span>
          </a>
          <button
            onClick={save}
            disabled={update.isPending}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
          >
            {update.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Salvar
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1440px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="grid gap-5">
          <Section title="Cor" desc="A paleta é aplicada em todo o site.">
            <PalettePicker value={palette} onChange={setPalette} showLabels />
          </Section>

          <Section title="Contato" desc="O WhatsApp aparece em todos os botões do site.">
            <Field label="WhatsApp (só números, com DDD e país se precisar)" value={form.whatsapp} onChange={v => set("whatsapp", v)} placeholder="5511999999999" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cidade" value={form.city} onChange={v => set("city", v)} />
              <Field label="Horário de atendimento" value={form.hours} onChange={v => set("hours", v)} />
            </div>
            <Field label="Endereço" value={form.address} onChange={v => set("address", v)} />
          </Section>

          <Section title="Marca">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do negócio" value={form.brandName} onChange={v => set("brandName", v)} />
              <Field label="Slogan" value={form.slogan} onChange={v => set("slogan", v)} />
            </div>
          </Section>

          <Section title="Página inicial" desc="O primeiro texto que o visitante vê.">
            <Field label="Título" value={form.heroTitle} onChange={v => set("heroTitle", v)} />
            <Field label="Destaque (em itálico)" value={form.heroHighlight} onChange={v => set("heroHighlight", v)} />
            <Field label="Subtítulo" value={form.heroSubtitle} onChange={v => set("heroSubtitle", v)} multiline />
            <Field label="Texto do botão principal" value={form.heroCta} onChange={v => set("heroCta", v)} />
            <ImagePicker label="Imagem principal" value={form.heroImage} onChange={v => set("heroImage", v)} suggestions={heroSuggestions} />
          </Section>

          <Section title="Serviços" desc="Até 6 serviços ou soluções em destaque.">
            {form.services.map((s, i) => (
              <div key={i} className="grid gap-3 rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-stone">Serviço {i + 1}</span>
                </div>
                <Field label="Título" value={s.title} onChange={v => setForm(f => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, title: v } : x)) }))} />
                <Field label="Descrição" value={s.desc} onChange={v => setForm(f => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, desc: v } : x)) }))} multiline />
                <Field label="Etiqueta (opcional, ex.: a partir de R$ 150)" value={s.meta} onChange={v => setForm(f => ({ ...f, services: f.services.map((x, k) => (k === i ? { ...x, meta: v } : x)) }))} />
              </div>
            ))}
          </Section>

          <Section title="Portfólio" desc="As imagens que desfilam em movimento no seu site. Clique em uma sugestão para trocar.">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {form.portfolio.map((img, i) => (
                <ImagePicker
                  key={i}
                  label={`Imagem ${i + 1}`}
                  value={img}
                  onChange={v => setForm(f => ({ ...f, portfolio: f.portfolio.map((x, k) => (k === i ? v : x)) }))}
                  suggestions={pool.slice(0, 6)}
                />
              ))}
            </div>
          </Section>
        </div>

        {/* Pré-visualização */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-xl shadow-black/5">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold">
                <Eye className="size-4" /> Pré-visualização ao vivo
              </span>
              <div className="flex rounded-full bg-paper p-1">
                <button
                  onClick={() => setDevice("desktop")}
                  className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${device === "desktop" ? "bg-white shadow-sm" : "text-stone"}`}
                >
                  Desktop
                </button>
                <button
                  onClick={() => setDevice("mobile")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium ${device === "mobile" ? "bg-white shadow-sm" : "text-stone"}`}
                >
                  <Smartphone className="size-3.5" /> Celular
                </button>
              </div>
            </div>
            <div className={`grid place-items-center bg-paper p-4 ${device === "mobile" ? "" : ""}`}>
              <div className={`overflow-hidden rounded-2xl bg-white shadow-inner ring-1 ring-ink/10 ${device === "mobile" ? "w-[300px]" : "w-full"}`}>
                <DemoThumb niche={niche} palette={pal} content={draft} whatsapp={digits(form.whatsapp)} offset={0} className="aspect-[3/4]" />
              </div>
            </div>
            <p className="border-t border-ink/10 px-4 py-3 text-[12px] text-stone">
              Mostrando o topo da página. Para ver o site inteiro com suas alterações salvas, use <strong>Ver</strong>.
            </p>
          </div>
          <div className="mt-4 grid gap-2 text-[13px] text-stone">
            <span className="flex items-center gap-2">
              <Lock className="size-3.5" /> Só você, logado nesta conta, consegue ver e usar este painel.
            </span>
            <span className="flex items-center gap-2">
              <Check className="size-3.5 text-emerald-600" /> As alterações entram no ar assim que você clica em Salvar.
            </span>
            <span className="flex items-center gap-2">
              <ImageIcon className="size-3.5" /> Seu link exclusivo: <a className="font-mono text-ink underline" href={`/s/${site.id}`} target="_blank" rel="noreferrer">/s/{site.id}</a>
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
