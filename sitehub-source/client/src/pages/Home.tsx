import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, ChevronDown, CreditCard, Gauge, LayoutDashboard, Link2, MessageCircle, Palette, Search, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { NICHES, nicheBySlug } from "@/data/niches";
import { CATEGORIES } from "@/data/categories";
import type { CategoryId, Niche, PaletteId } from "@/data/types";
import { paletteById, PALETTES } from "@/data/palettes";
import { searchNiches } from "@/lib/search";
import { whatsappLink } from "@/config";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { sitePath } from "@/lib/siteRoutes";
import DemoThumb from "@/components/DemoThumb";
import PalettePicker from "@/components/PalettePicker";
import SmartSearch from "@/components/SmartSearch";
import { Wordmark } from "@/components/Brand";
import { WhatsAppIcon } from "@/components/demo/DemoSite";

const STORAGE_COLORS = "vitrine:card-colors";

function useCardColors() {
  const [colors, setColors] = useState<Record<string, PaletteId>>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_COLORS) || "{}");
    } catch {
      return {};
    }
  });
  const set = (slug: string, c: PaletteId) => {
    setColors(prev => {
      const next = { ...prev, [slug]: c };
      localStorage.setItem(STORAGE_COLORS, JSON.stringify(next));
      return next;
    });
  };
  return [colors, set] as const;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "todos">("todos");
  const [sort, setSort] = useState<"catalogo" | "az">("catalogo");
  const [colors, setColor] = useCardColors();
  const { config, priceLabel } = usePublicConfig();

  useEffect(() => {
    document.title = "Vitrion Sites — sites prontos para o seu negócio";
  }, []);

  const results = useMemo(() => {
    let list = searchNiches(NICHES, query).map(r => r.niche);
    if (category !== "todos") list = list.filter(n => n.category === category);
    if (sort === "az") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return list;
  }, [query, category, sort]);

  const searching = query.trim().length > 0;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Nav />
      <Hero query={query} setQuery={setQuery} />

      {/* Marquee */}
      <div className="relative z-0 overflow-hidden border-y border-ink/10 bg-ink py-4 text-paper">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-[14px] font-medium uppercase tracking-[0.18em]">
          {[...Array(2)].flatMap((_, k) =>
            ["31 modelos prontos", "Demonstração ao vivo", "Escolha da cor", "WhatsApp integrado", "100% responsivo", "Link exclusivo", "Rápido de publicar"].map(t => (
              <span key={`${k}-${t}`} className="flex items-center gap-10">
                {t} <span className="size-1.5 rounded-full bg-lime" />
              </span>
            )),
          )}
        </div>
      </div>

      {/* Catálogo */}
      <section id="modelos" className="mx-auto max-w-[1400px] px-5 pb-24 pt-20 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="text-[12px] font-semibold uppercase tracking-[0.2em] text-stone">Catálogo</div>
            <h2 className="mt-3 font-display text-[46px] leading-[0.98] sm:text-[64px]">
              {searching ? (
                <>
                  Resultados para <em className="text-ink/60">“{query.trim()}”</em>
                </>
              ) : (
                <>
                  Um site para cada tipo de <em>negócio</em>
                </>
              )}
            </h2>
            <p className="mt-4 text-[16px] text-stone">
              {results.length} {results.length === 1 ? "modelo encontrado" : "modelos encontrados"}
              {category !== "todos" && <> em {CATEGORIES.find(c => c.id === category)?.label}</>}. Todos com demonstração real e compra online.
            </p>
          </div>
          <label className="relative inline-flex items-center">
            <span className="sr-only">Ordenar</span>
            <select
              value={sort}
              onChange={e => setSort(e.target.value as "catalogo" | "az")}
              className="h-11 appearance-none rounded-full border border-ink/15 bg-white pl-5 pr-10 text-[14px] font-medium outline-none hover:border-ink"
            >
              <option value="catalogo">Ordem do catálogo</option>
              <option value="az">Nome (A–Z)</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 size-4" />
          </label>
        </div>

        {/* Filtros de categoria */}
        <div className="no-scrollbar -mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: "todos" as const, label: "Todos" }, ...CATEGORIES].map(c => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id as CategoryId | "todos")}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-[14px] font-medium transition ${
                category === c.id ? "border-ink bg-ink text-paper" : "border-ink/10 bg-white hover:border-ink/30"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Grade */}
        {results.length > 0 ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((n, i) => (
              <CatalogCard
                key={n.slug}
                niche={n}
                index={i}
                color={colors[n.slug] ?? n.defaultColor}
                onColor={c => setColor(n.slug, c)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-[28px] border border-dashed border-ink/20 bg-white p-14 text-center">
            <Search className="mx-auto size-8 text-stone" />
            <h3 className="mt-4 font-display text-[32px]">Nenhum modelo encontrado</h3>
            <p className="mt-2 text-[15px] text-stone">Tente outro termo, como “clínica”, “restaurante” ou “oficina”.</p>
            <button onClick={() => { setQuery(""); setCategory("todos"); }} className="mt-6 rounded-full bg-ink px-5 py-3 text-[14px] font-semibold text-paper">
              Ver todos os modelos
            </button>
          </div>
        )}
      </section>

      {config.maintenanceMessage && (
        <div className="border-b border-ink/10 bg-lime/40">
          <div className="mx-auto max-w-[1400px] px-5 py-3 text-center text-[13.5px] font-semibold sm:px-8">{config.maintenanceMessage}</div>
        </div>
      )}
      <HowItWorks priceLabel={priceLabel} />
      <Features />
      <ColorsShowcase />
      <Faq />
      <FinalCta price={`${priceLabel}/mês`} />
      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all ${scrolled ? "py-3" : "py-5"}`}>
      <div className={`mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8`}>
        <div className={`flex items-center gap-8 rounded-full transition ${scrolled ? "bg-white/85 px-5 py-2.5 shadow-sm ring-1 ring-ink/10 backdrop-blur-xl" : ""}`}>
          <Link href="/">
            <Wordmark />
          </Link>
          <nav className="hidden items-center gap-7 text-[14px] font-medium lg:flex">
            <a href="#modelos" className="text-stone transition hover:text-ink">Modelos</a>
            <a href="#como-funciona" className="text-stone transition hover:text-ink">Como funciona</a>
            <a href="#cores" className="text-stone transition hover:text-ink">Cores</a>
            <a href="#duvidas" className="text-stone transition hover:text-ink">Dúvidas</a>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <AdminNavLink />
          <Link
            href="/meu-negocio"
            title="Acessar meu negócio"
            aria-label="Acessar meu negócio"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white/80 px-3.5 py-2.5 text-[13.5px] font-semibold ring-1 ring-ink/10 backdrop-blur transition hover:bg-white md:px-4"
          >
            <BriefcaseBusiness className="size-4" />
            <span className="hidden md:inline">Acessar meu negócio</span>
          </Link>
          <a
            href={whatsappLink("Olá! Vi a vitrine de sites e quero saber mais.")}
            target="_blank"
            rel="noreferrer"
            aria-label="Falar no WhatsApp"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-3.5 py-2.5 text-[13.5px] font-semibold text-paper transition hover:bg-ink/85 sm:px-5"
          >
            <WhatsAppIcon className="size-4" />
            <span className="hidden sm:inline">Fale conosco</span>
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
  const [, navigate] = useLocation();
  const fan = [nicheBySlug("clinicas-odontologicas")!, nicheBySlug("barbearias")!, nicheBySlug("restaurantes-e-lanchonetes")!].filter(Boolean);
  return (
    <section className="relative z-10 overflow-x-clip paper-grid pt-32 sm:pt-40">
      <div className="pointer-events-none absolute -right-40 top-10 size-[620px] rounded-full bg-lime/25 blur-[120px]" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-16 px-5 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold">
            <span className="size-1.5 rounded-full bg-lime ring-1 ring-ink/60" />
            31 modelos para 31 tipos de negócio
          </span>
          <h1 className="mt-7 font-display text-[54px] leading-[0.94] tracking-[-0.01em] sm:text-[76px] lg:text-[88px]">
            O site certo para o seu negócio.
            <br />
            <em className="relative">
              Pronto para <span className="relative inline-block">
                vender
                <span className="absolute -bottom-1 left-0 h-[10px] w-full -skew-x-12 rounded-sm bg-lime/70 -z-10" />
              </span>
            </em>
            .
          </h1>
          <p className="mt-6 max-w-xl text-[17.5px] leading-relaxed text-stone">
            Escolha o tipo de site, veja a demonstração funcionando de verdade, teste as cores e leve. Cada modelo já vem pensado para gerar contatos no WhatsApp.
          </p>
          <div className="mt-10 max-w-2xl">
            <SmartSearch value={query} onChange={setQuery} />
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-[14px] text-stone">
            {["Demonstração ao vivo", "Escolha da cor", "Link exclusivo"].map(t => (
              <span key={t} className="flex items-center gap-2">
                <Check className="size-4 text-ink" strokeWidth={3} /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* Leque de miniaturas ao vivo */}
        <div className="relative hidden h-[560px] lg:block">
          {fan.map((n, i) => {
            const cfg = [
              { left: "0%", top: "18%", rot: -7, z: 10, w: "300px" },
              { left: "22%", top: "4%", rot: 0, z: 30, w: "340px" },
              { left: "50%", top: "30%", rot: 6, z: 20, w: "300px" },
            ][i];
            return (
              <div key={n.slug} className="absolute animate-float" style={{ left: cfg.left, top: cfg.top, zIndex: cfg.z, width: cfg.w, ["--r" as string]: `${cfg.rot}deg`, animationDelay: `${i * 1.2}s` }}>
                <div role="link" tabIndex={0} onClick={() => navigate(sitePath(n.slug))} className="cursor-pointer">
                  <div className="overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_40px_80px_-40px_rgba(14,14,16,0.55)] transition hover:shadow-[0_50px_100px_-40px_rgba(14,14,16,0.7)]">
                    <div className="flex items-center gap-1.5 border-b border-ink/10 bg-paper px-4 py-2.5">
                      <span className="size-2 rounded-full bg-ink/15" />
                      <span className="size-2 rounded-full bg-ink/15" />
                      <span className="size-2 rounded-full bg-ink/15" />
                      <span className="ml-3 truncate text-[11px] text-stone">{n.shortName.toLowerCase()}.com.br</span>
                    </div>
                    <DemoThumb niche={n} className="aspect-[4/5]" />
                  </div>
                </div>
              </div>
            );
          })}
          <div className="absolute bottom-6 left-4 z-40 flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
            <span className="grid size-9 place-items-center rounded-xl bg-lime">
              <MessageCircle className="size-4.5" />
            </span>
            <div>
              <div className="text-[13.5px] font-semibold">Novo contato no WhatsApp</div>
              <div className="text-[12px] text-stone">“Olá! Gostaria de agendar uma avaliação…”</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CatalogCard({ niche, color, onColor, index }: { niche: Niche; color: PaletteId; onColor: (c: PaletteId) => void; index: number }) {
  const [, navigate] = useLocation();
  const pal = paletteById(color);
  const { priceLabel } = usePublicConfig();
  const cat = CATEGORIES.find(c => c.id === niche.category);
  const href = sitePath(niche.slug);
  return (
    <article
      onClick={() => navigate(href)}
      role="link"
      tabIndex={0}
      onKeyDown={e => e.key === "Enter" && navigate(href)}
      className="group flex animate-fade-up flex-col overflow-hidden rounded-[26px] border border-ink/10 bg-white transition duration-300 hover:-translate-y-1.5 hover:border-ink/25 hover:shadow-[0_40px_80px_-40px_rgba(14,14,16,0.45)]"
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <div className="flex items-center gap-1.5 border-b border-ink/10 bg-paper/70 px-4 py-2.5">
        <span className="size-2 rounded-full bg-ink/15" />
        <span className="size-2 rounded-full bg-ink/15" />
        <span className="size-2 rounded-full bg-ink/15" />
        <span className="ml-2 truncate rounded-md bg-white px-2.5 py-1 text-[11px] text-stone ring-1 ring-ink/5">
          {niche.brand.name.toLowerCase().replace(/\s+/g, "")}.com.br
        </span>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden" style={{ background: pal.bg }}>
        <DemoThumb niche={niche} palette={pal} className="absolute inset-0 transition duration-700 group-hover:scale-[1.015]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/0 via-ink/0 to-transparent opacity-0 transition group-hover:from-ink/45 group-hover:opacity-100" />
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold shadow-sm ring-1 ring-ink/10">
          {priceLabel}<span className="font-normal text-stone">/mês</span>
        </span>
        <div className="absolute inset-x-4 bottom-4 flex translate-y-3 items-center justify-between opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="rounded-full bg-paper px-4 py-2.5 text-[13.5px] font-semibold text-ink shadow-lg">Ver demonstração</span>
          <span className="grid size-10 place-items-center rounded-full bg-lime text-ink shadow-lg">
            <ArrowUpRight className="size-4.5" />
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[19px] font-semibold leading-tight">{niche.name}</h3>
          <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-stone ring-1 ring-ink/5">{cat?.label}</span>
        </div>
        <p className="mt-2 flex-1 text-[14px] leading-relaxed text-stone">{niche.summary}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
          <div className="min-w-0" onClick={e => e.stopPropagation()}>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-stone">Cor · {pal.label}</div>
            <PalettePicker value={pal.id} onChange={onColor} size="sm" />
          </div>
          <ArrowRight className="size-4 shrink-0 -translate-x-1 text-stone opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
        </div>
      </div>
    </article>
  );
}

function SectionTitle({ kicker, title, text, center = false }: { kicker: string; title: React.ReactNode; text?: string; center?: boolean }) {
  return (
    <div className={`${center ? "mx-auto text-center" : ""} max-w-2xl`}>
      <div className="text-[12px] font-semibold uppercase tracking-[0.2em] text-stone">{kicker}</div>
      <h2 className="mt-3 font-display text-[44px] leading-[1.0] sm:text-[60px]">{title}</h2>
      {text && <p className="mt-4 text-[16.5px] leading-relaxed text-stone">{text}</p>}
    </div>
  );
}

function HowItWorks({ priceLabel }: { priceLabel: string }) {
  const steps = [
    { n: "01", t: "Escolha o tipo de site", d: "Use a busca inteligente ou navegue pelo catálogo de 30 modelos.", icon: Search },
    { n: "02", t: "Veja a demonstração", d: "Navegue pelo site real, completo, exatamente como ele ficaria no seu negócio.", icon: Sparkles },
    { n: "03", t: "Escolha a cor e compre", d: `Teste as 9 cores, informe seu WhatsApp e pague com cartão no site: ${priceLabel}/mês.`, icon: CreditCard },
    { n: "04", t: "Receba seu link exclusivo", d: "Seu site entra no ar na hora, com link exclusivo e painel para editar textos e fotos.", icon: Link2 },
  ];
  return (
    <section id="como-funciona" className="border-y border-ink/10 bg-white">
      <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle kicker="Como funciona" title={<>Do catálogo ao site no ar, <em>sem complicação</em></>} />
          <p className="max-w-sm text-[15.5px] text-stone">Você não precisa saber nada de tecnologia. Escolhe, vê, aprova e recebe pronto.</p>
        </div>
        <div className="mt-16 grid gap-px overflow-hidden rounded-[28px] bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(s => (
            <div key={s.n} className="group bg-paper p-8 transition hover:bg-lime/25">
              <div className="flex items-center justify-between">
                <span className="font-display text-[44px] leading-none text-ink/20 transition group-hover:text-ink">{s.n}</span>
                <span className="grid size-11 place-items-center rounded-2xl bg-white ring-1 ring-ink/10">
                  <s.icon className="size-5" />
                </span>
              </div>
              <h3 className="mt-10 text-[19px] font-semibold">{s.t}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-stone">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const feats = [
    { icon: WhatsAppIcon, t: "WhatsApp em todo lugar", d: "Botões estratégicos no topo, nos serviços, nos preços e flutuante na tela. O visitante fala com você em 1 clique." },
    { icon: Palette, t: "A sua cor, aplicada em tudo", d: "Vermelho, azul, amarelo, laranja, roxo, preto, branco, off-white ou marrom — o site inteiro muda na hora." },
    { icon: Smartphone, t: "Perfeito no celular", d: "A maioria dos seus clientes acessa pelo celular. Cada modelo é pensado primeiro para a tela pequena." },
    { icon: Gauge, t: "Rápido e pronto para o Google", d: "Estrutura enxuta, carregamento rápido e organização por seções que ajudam o Google a entender seu negócio." },
  ];
  return (
    <section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
      <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <SectionTitle kicker="Estratégia" title={<>Não é só bonito. <em>É feito para converter.</em></>} text="Cada modelo segue a mesma lógica: responder rápido as dúvidas do cliente, mostrar prova social e facilitar o contato." />
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {[
              "Seções na ordem que o cliente decide",
              "Preços e diferenciais em destaque",
              "Depoimentos com cara de verdade",
              "Dúvidas respondidas antes do contato",
            ].map(p => (
              <div key={p} className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white p-4 text-[14.5px]">
                <ShieldCheck className="mt-0.5 size-5 shrink-0" /> {p}
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {feats.map((f, i) => (
            <div key={f.t} className={`rounded-[26px] border border-ink/10 p-7 ${i === 0 ? "bg-ink text-paper sm:row-span-2 sm:flex sm:flex-col sm:justify-between" : "bg-white"}`}>
              <span className={`grid size-12 place-items-center rounded-2xl ${i === 0 ? "bg-lime text-ink" : "bg-paper ring-1 ring-ink/10"}`}>
                <f.icon className="size-5" />
              </span>
              <div className={i === 0 ? "mt-16" : "mt-6"}>
                <h3 className="text-[20px] font-semibold">{f.t}</h3>
                <p className={`mt-2 text-[14.5px] leading-relaxed ${i === 0 ? "text-paper/70" : "text-stone"}`}>{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ColorsShowcase() {
  const niche = nicheBySlug("clinicas-de-estetica") ?? NICHES[1];
  const [color, setColor] = useState<PaletteId>("off-white");
  const pal = paletteById(color);
  return (
    <section id="cores" className="relative overflow-hidden border-y border-ink/10 bg-white">
      <div className="mx-auto grid max-w-[1400px] gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div>
          <SectionTitle kicker="Personalização" title={<>Teste as cores. <em>O site muda inteiro.</em></>} text="Escolha uma das 9 cores abaixo e veja a demonstração ao lado mudar na hora. A cor escolhida vai junto com a sua compra." />
          <div className="mt-10 grid grid-cols-3 gap-3">
            {PALETTES.map(p => (
              <button
                key={p.id}
                onClick={() => setColor(p.id)}
                className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${color === p.id ? "border-ink bg-paper" : "border-ink/10 hover:border-ink/30"}`}
              >
                <span className="size-8 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: p.swatch }} />
                <span className="text-[14px] font-medium">{p.label}</span>
              </button>
            ))}
          </div>
          <Link href={sitePath(niche.slug)} className="mt-10 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[14.5px] font-semibold text-paper">
            Ver na demonstração completa <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-[28px] border border-ink/10 shadow-[0_50px_100px_-50px_rgba(14,14,16,0.6)]">
            <div className="flex items-center gap-1.5 border-b border-ink/10 bg-paper px-4 py-3">
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="ml-3 text-[12px] text-stone">{niche.brand.name.toLowerCase()}.com.br · {pal.label}</span>
            </div>
            <DemoThumb niche={niche} palette={pal} className="aspect-[4/3.4]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const { priceLabel } = usePublicConfig();
  const items = [
    { q: "Quanto custa?", a: `Cada site custa ${priceLabel} por mês, no cartão de crédito, direto no site. A cobrança é automática todo mês e não há taxa de instalação.` },
    { q: "Como recebo o meu site?", a: "Assim que o pagamento é aprovado, seu site entra no ar em um link exclusivo (vitrionsites.com/s/seucodigo), salvo na sua conta em “Acessar meu negócio”." },
    { q: "Consigo editar sozinho?", a: "Sim! Seu painel permite trocar textos, fotos, serviços, preços, depoimentos, perguntas frequentes, endereço, WhatsApp e cor. As mudanças aparecem na hora. Se precisar, nosso suporte também edita por você." },
    { q: "Posso cancelar quando quiser?", a: "Pode, sem multa. O site continua no ar até o fim do período já pago. Depois disso ele sai do ar, mas seus textos e fotos ficam salvos: basta pagar novamente para reativar." },
    { q: "Como funciona o pagamento?", a: "O pagamento é feito com cartão de crédito e a mensalidade é cobrada automaticamente todo mês pelo Mercado Pago. Se algum pagamento falhar, avisamos e te ajudamos a atualizar o cartão." },
    { q: "Posso mudar de cor depois?", a: "Claro. A paleta de cores pode ser trocada a qualquer momento, inclusive depois de publicado, direto no seu painel." },
    { q: "O WhatsApp já vem funcionando?", a: "Sim. Todos os botões levam para o seu número, com mensagens prontas diferentes para cada serviço." },
  ];
  return (
    <section id="duvidas" className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.4fr]">
        <SectionTitle kicker="Dúvidas" title={<>Perguntas <em>frequentes</em></>} text="Não achou o que procurava? Fale com a gente no WhatsApp." />
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {items.map((it, i) => (
            <details key={it.q} className="group py-6" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17.5px] font-semibold">
                {it.q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper ring-1 ring-ink/10 transition group-open:rotate-45">
                  <span className="text-[18px] leading-none">+</span>
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-stone">{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta({ price }: { price: string }) {
  return (
    <section className="px-4 pb-24">
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[36px] bg-ink px-6 py-20 text-paper sm:px-16 sm:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[460px] rounded-full bg-lime/20 blur-[90px]" />
        <div className="relative grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <h2 className="font-display text-[52px] leading-[0.96] sm:text-[78px]">
              O seu site pode estar no ar <em className="text-lime">essa semana</em>.
            </h2>
            <p className="mt-6 max-w-lg text-[17px] text-paper/70">Todos os modelos por {price} — sem taxa de instalação, com personalização, WhatsApp integrado, link exclusivo e seu painel para editar quando quiser. Cancele quando quiser.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <a href="#modelos" className="rounded-full bg-lime px-7 py-4 text-[15px] font-semibold text-ink transition hover:brightness-95">
              Escolher meu modelo
            </a>
            <a
              href={whatsappLink("Olá! Tenho uma dúvida sobre os modelos de site.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-7 py-4 text-[15px] font-semibold"
            >
              <WhatsAppIcon className="size-4" /> Falar no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-white">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-10 text-[13.5px] text-stone sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Wordmark />
        <p>Modelos de demonstração. Marcas, textos e imagens são ilustrativos.</p>
        <div className="flex gap-5">
          <a href="#modelos" className="hover:text-ink">Modelos</a>
          <Link href="/meu-negocio" className="hover:text-ink">Acessar meu negócio</Link>
          <AdminNavLink text />
        </div>
      </div>
    </footer>
  );
}

function AdminNavLink({ text = false }: { text?: boolean }) {
  const { isAdmin } = useFirebaseAuth();
  if (!isAdmin) return null;
  return (
    <Link
      href="/admin"
      className={
        text
          ? "font-semibold text-ink hover:underline"
          : "inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-lime transition hover:bg-ink/90"
      }
    >
      {!text && <ShieldCheck className="size-4" />}
      <span className="hidden sm:inline">Painel Vitrion</span>
      {!text && <span className="sm:hidden">Admin</span>}
    </Link>
  );
}
