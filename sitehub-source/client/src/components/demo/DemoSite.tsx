import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronDown, Mail, MapPin, Menu as MenuIcon, Plus, Quote, Star, Minus, X, Instagram } from "lucide-react";
import type { Niche } from "@/data/types";
import { imageUrl } from "@/data/types";
import { paletteVars, type Palette } from "@/data/palettes";
import { applySiteContent, type ImageResolver, type SiteContent } from "@shared/siteContent";
import { whatsappLink } from "@/lib/format";
import { iconFor } from "./icons";
import AnimatedNumber from "./AnimatedNumber";
import { portfolioImages } from "@/data/portfolioPool";
import FashionStoreDemo from "./FashionStoreDemo";

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.43 9.43 0 0 1-4.8-1.32l-.35-.2-3.57.93.95-3.48-.23-.36a9.4 9.4 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.46-9.44a9.4 9.4 0 0 1 6.68 2.77 9.37 9.37 0 0 1 2.77 6.68c0 5.21-4.25 9.45-9.45 9.45m8.04-17.5A11.32 11.32 0 0 0 12.05.7C5.77.7.66 5.8.66 12.08c0 2 .52 3.96 1.52 5.69L.56 23.7l6.07-1.59a11.36 11.36 0 0 0 5.42 1.38h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05" />
    </svg>
  );
}

type Props = {
  niche: Niche;
  palette: Palette;
  /** Quando true (miniatura), desativa elementos fixos e interações externas. */
  embedded?: boolean;
  /** WhatsApp específico (site comprado). */
  whatsapp?: string;
  /** Personalizações feitas pelo dono no painel. */
  content?: SiteContent | null;
  /** Produto aberto na subpágina do modelo de loja. */
  productId?: string;
  /** Resolve referências de imagem enviadas ("@img:chave"). */
  resolve?: ImageResolver;
  /** Base dos links de produto (site publicado). */
  linkBase?: string;
};

type Resolved = Niche & {
  logo?: string;
  hide: Record<string, boolean>;
  labels: any;
  contact: Niche["contact"] & { email?: string; instagram?: string; mapsUrl?: string; whatsapp?: string };
  why: Niche["why"] & { image?: string };
};

const ratingOf = (n: Niche) => (/^\d[,.]\d$/.test(n.stats[1]?.value ?? "") ? n.stats[1].value : "5,0");
const isHidden = (n: Resolved, key: string) => !!n.hide?.[key];

export default function DemoSite(props: Props) {
  const niche = applySiteContent(props.niche, props.content, props.resolve) as Resolved;
  const p = props.palette;
  const embedded = props.embedded ?? false;
  const whatsapp = props.whatsapp || niche.contact?.whatsapp;
  const wa = (msg?: string) => whatsappLink(whatsapp || "", msg ?? niche.whatsappMessage);
  const initial = niche.brand.name.trim().charAt(0).toUpperCase();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  if (niche.slug === "loja-de-roupas") {
    return (
      <FashionStoreDemo niche={niche} palette={p} whatsapp={whatsapp} productId={props.productId} embedded={embedded} linkBase={props.linkBase} />
    );
  }

  const btnPrimary =
    (p.id === "branco" ? "ring-1 ring-[var(--d-ink)]/15 " : "") +
    "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--p)] px-5 py-3 text-[14.5px] font-semibold text-[var(--p-ink)] shadow-[0_10px_30px_-12px_var(--p)] transition hover:bg-[var(--p-deep)] hover:-translate-y-0.5 sm:px-6 sm:py-3.5 sm:text-[15px]";
  const btnGhost =
    "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--d-line)] bg-transparent px-5 py-3 text-[14.5px] font-semibold text-[var(--d-ink)] transition hover:bg-[var(--d-surface)] sm:px-6 sm:py-3.5 sm:text-[15px]";
  const eyebrow =
    "inline-flex items-center gap-2 rounded-full border border-[var(--d-line)] bg-[var(--p-soft)] px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[var(--p-txt)] ring-1 ring-[var(--p-txt)]/15 sm:text-[12.5px]";
  const sectionKicker = "text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--p-txt)] sm:text-[12.5px]";
  const display = "font-display font-normal tracking-[-0.01em]";
  const h1Size = "text-[clamp(2.35rem,9.5vw,4.75rem)]";
  const h2Size = "text-[clamp(2rem,6.4vw,3.375rem)]";
  const wrap = "mx-auto w-full max-w-[1200px] px-5 sm:px-6 lg:px-10";

  const immersive = niche.layout === "immersive";
  const centered = niche.layout === "centered";
  const editorial = niche.layout === "editorial";
  const headerText = immersive ? "text-white" : "text-[var(--d-ink)]";

  const navItems: [string, string][] = [
    ["Início", "#inicio"],
    ["Serviços", "#servicos"],
    [niche.offerings && !isHidden(niche, "offerings") ? "Valores" : "Sobre", niche.offerings && !isHidden(niche, "offerings") ? "#valores" : "#sobre"],
    ["Depoimentos", "#depoimentos"],
    ["Dúvidas", "#faq"],
  ];
  const Logo = () =>
    niche.logo ? (
      <img src={niche.logo} alt={niche.brand.name} className="h-10 w-10 rounded-xl object-cover sm:h-11 sm:w-11" />
    ) : (
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--p)] text-lg font-semibold text-[var(--p-ink)]">
        <span className={display}>{initial}</span>
      </span>
    );

  return (
    <div style={paletteVars(p)} className="overflow-x-clip font-sans antialiased selection:bg-[var(--p)] selection:text-[var(--p-ink)]" data-demo>
      {/* HEADER */}
      <header
        className={`${embedded ? "relative" : immersive ? "absolute inset-x-0 top-0 z-30" : "sticky top-0 z-30 border-b border-[var(--d-line)] backdrop-blur-xl"} ${headerText}`}
        style={!immersive ? { background: p.dark ? "color-mix(in srgb, var(--d-bg) 82%, transparent)" : "rgba(255,255,255,0.82)" } : undefined}
      >
        <div className={`${wrap} flex h-[64px] items-center justify-between gap-3 sm:h-[72px]`}>
          <a href="#inicio" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Logo />
            <span className="min-w-0 leading-tight">
              <span className={`block truncate text-[17px] sm:text-[19px] ${display}`}>{niche.brand.name}</span>
              <span className={`hidden text-[11px] uppercase tracking-[0.16em] sm:block ${immersive ? "text-white/60" : "text-[var(--d-muted)]"}`}>
                {niche.brand.slogan}
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 text-[14.5px] font-medium lg:flex">
            {navItems.map(([label, href]) => (
              <a key={href} href={href} className="opacity-75 transition hover:opacity-100">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a href={wa()} target="_blank" rel="noreferrer" className={`${btnPrimary} !px-4 !py-2.5 text-[13.5px] sm:!px-5`}>
              <WhatsAppIcon className="size-4" />
              <span className="hidden sm:inline">{niche.hero.cta}</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>
            {!embedded && (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Abrir menu"
                className="grid size-10 place-items-center rounded-full border border-current/20 lg:hidden"
              >
                <MenuIcon className="size-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MENU MOBILE */}
      {menuOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-x-3 top-3 max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-[26px] bg-[var(--d-bg)] p-6 text-[var(--d-ink)] shadow-2xl ring-1 ring-[var(--d-line)]">
            <div className="flex items-center justify-between">
              <span className="flex min-w-0 items-center gap-2.5">
                <Logo />
                <span className={`truncate text-[18px] ${display}`}>{niche.brand.name}</span>
              </span>
              <button onClick={() => setMenuOpen(false)} className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--d-surface)]" aria-label="Fechar menu">
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-6 grid gap-1">
              {navItems.map(([label, href]) => (
                <a key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-2xl px-4 py-3.5 text-[17px] font-semibold transition hover:bg-[var(--d-surface)]">
                  {label}
                </a>
              ))}
            </nav>
            <a href={wa()} target="_blank" rel="noreferrer" className={`${btnPrimary} mt-5 w-full`}>
              <WhatsAppIcon className="size-4" /> {niche.hero.cta}
            </a>
          </div>
        </div>
      )}

      {/* HERO */}
      <section id="inicio" className="relative overflow-hidden">
        {immersive ? (
          <div className="relative flex min-h-[92vh] items-end pb-16 pt-32 sm:pb-20 sm:pt-40">
            <img src={imageUrl(niche.image, 2000)} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />
            <div className={`${wrap} relative grid gap-8 text-white lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-10`}>
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] backdrop-blur sm:text-[12.5px]">
                  <span className="size-1.5 rounded-full bg-[var(--p)]" />
                  {niche.hero.eyebrow}
                </span>
                <h1 className={`mt-5 ${h1Size} leading-[0.98] lg:text-[92px] ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-white/75 sm:mt-6 sm:text-[17px]">{niche.hero.subtitle}</p>
                <div className="mt-7 flex flex-wrap gap-3 sm:mt-9">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a
                    href="#servicos"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-5 py-3 text-[14.5px] font-semibold text-white backdrop-blur transition hover:bg-white/10 sm:px-6 sm:py-3.5 sm:text-[15px]"
                  >
                    {niche.hero.secondaryCta}
                  </a>
                </div>
              </div>
              <ul className="flex flex-col gap-2.5 sm:gap-3 lg:pb-3">
                {niche.hero.badges.slice(0, 4).map(b => (
                  <li key={b} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-[14px] backdrop-blur sm:text-[14.5px]">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--p)] text-[var(--p-ink)]">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : centered ? (
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_top,var(--p-soft),transparent_70%)]" />
            <div className="relative pb-12 pt-14 sm:pb-14 sm:pt-20">
              <div className="mx-auto max-w-4xl px-5 text-center sm:px-6">
                <span className={eyebrow}>{niche.hero.eyebrow}</span>
                <h1 className={`mt-6 ${h1Size} leading-[1.0] sm:mt-7 lg:text-[84px] ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-[var(--d-muted)] sm:mt-6 sm:text-[17px]">{niche.hero.subtitle}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3 sm:mt-9">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a href="#servicos" className={btnGhost}>
                    {niche.hero.secondaryCta}
                  </a>
                </div>
                <div className="mt-7 flex flex-wrap justify-center gap-x-7 gap-y-3 sm:mt-8">
                  {niche.hero.badges.map(b => (
                    <span key={b} className="flex items-center gap-2 text-[13.5px] text-[var(--d-muted)] sm:text-[14px]">
                      <Check className="size-4 text-[var(--p-txt)]" strokeWidth={3} />
                      {b}
                    </span>
                  ))}
                </div>
              </div>
              <div className={`${wrap} mt-10 sm:mt-14`}>
                <div className="relative">
                  <img
                    src={imageUrl(niche.image, 2000)}
                    alt=""
                    className="aspect-[4/3] w-full rounded-[22px] object-cover shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)] sm:aspect-[21/9] sm:rounded-[28px]"
                  />
                  <div className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-2xl bg-[var(--d-bg)] px-4 py-3 shadow-xl ring-1 ring-[var(--d-line)] sm:-bottom-7 sm:left-8 sm:gap-4 sm:px-5 sm:py-4">
                    <span className={`text-2xl text-[var(--p-txt)] sm:text-3xl ${display}`}>
                      <AnimatedNumber value={niche.stats[0].value} />
                    </span>
                    <span className="max-w-[130px] text-[12.5px] leading-snug text-[var(--d-muted)] sm:text-[13px]">{niche.stats[0].label}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative">
            <div className="pointer-events-none absolute -left-40 top-10 size-[420px] rounded-full bg-[var(--p-soft)] blur-3xl opacity-70 sm:size-[520px]" />
            <div className={`${wrap} relative grid items-center gap-10 pb-16 pt-12 sm:gap-14 sm:pb-24 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24`}>
              <div>
                <span className={eyebrow}>{niche.hero.eyebrow}</span>
                <h1 className={`mt-5 ${h1Size} leading-[1.02] sm:mt-7 sm:text-[62px] lg:text-[76px] ${editorial ? "lg:text-[84px]" : ""} ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[var(--d-muted)] sm:mt-6 sm:text-[17px]">{niche.hero.subtitle}</p>
                <div className="mt-7 flex flex-wrap gap-3 sm:mt-9">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a href="#servicos" className={btnGhost}>
                    {niche.hero.secondaryCta}
                  </a>
                </div>
                <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-3 border-t border-[var(--d-line)] pt-6 sm:mt-10 sm:pt-7">
                  {niche.hero.badges.map(b => (
                    <li key={b} className="flex items-center gap-2 text-[13.5px] text-[var(--d-muted)] sm:text-[14px]">
                      <Check className="size-4 text-[var(--p-txt)]" strokeWidth={3} />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div className="absolute -right-5 -top-5 hidden size-full rounded-[30px] border border-[var(--p-txt)]/35 sm:block" />
                <div className="absolute -bottom-6 -left-6 size-32 rounded-full bg-[var(--p-soft)] sm:size-40" />
                <img
                  src={imageUrl(niche.image, 1400)}
                  alt=""
                  className={`relative w-full rounded-[26px] object-cover shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)] sm:rounded-[30px] ${editorial ? "aspect-[4/3] sm:aspect-[4/5]" : "aspect-[4/3.2] sm:aspect-[5/5.4]"}`}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* STATS */}
      {!isHidden(niche, "stats") && niche.stats.length > 0 && (
        <section className="border-y border-[var(--d-line)] bg-[var(--d-surface)]">
          <div className={`${wrap} grid grid-cols-3 divide-x divide-[var(--d-line)] py-8 sm:py-10`}>
            {niche.stats.slice(0, 3).map(s => (
              <div key={s.label} className="px-2 text-center sm:px-8">
                <div className={`text-[clamp(1.4rem,5.5vw,3rem)] leading-none text-[var(--p-txt)] ${display}`}>
                  <AnimatedNumber value={s.value} />
                </div>
                <div className="mt-2 text-[11.5px] leading-snug text-[var(--d-muted)] sm:text-[14px]">{s.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SERVICES */}
      {!isHidden(niche, "services") && (
        <section id="servicos" className="scroll-mt-20 py-16 sm:py-24">
          <div className={wrap}>
            <div className="mb-10 flex flex-col gap-6 sm:mb-14 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className={sectionKicker}>{niche.labels.services.kicker}</div>
                <h2 className={`mt-3 ${h2Size} leading-[1.05] ${display}`}>{niche.labels.services.title}</h2>
              </div>
              <a href={wa()} target="_blank" rel="noreferrer" className={`${btnGhost} self-start`}>
                <WhatsAppIcon className="size-4" />
                Tirar dúvidas
              </a>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {niche.services.map(s => {
                const Icon = iconFor(s.icon as any);
                return (
                  <a
                    key={s.title}
                    href={wa(`Olá! Gostaria de saber mais sobre ${s.title}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-[22px] border border-[var(--d-line)] bg-[var(--d-bg)] p-6 transition hover:-translate-y-1 hover:border-[var(--p)] hover:shadow-[0_24px_50px_-30px_var(--p)] sm:p-7"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-12 place-items-center rounded-2xl bg-[var(--p-soft)] text-[var(--p-txt)] transition group-hover:bg-[var(--p)] group-hover:text-[var(--p-ink)]">
                        <Icon className="size-6" />
                      </span>
                      {s.meta && <span className="rounded-full bg-[var(--d-surface)] px-3 py-1 text-[12px] font-medium text-[var(--d-muted)]">{s.meta}</span>}
                    </div>
                    <h3 className="mt-5 text-[20px] font-semibold sm:mt-6 sm:text-[21px]">{s.title}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--d-muted)] sm:text-[15px]">{s.desc}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--p-txt)]">
                      Falar no WhatsApp <span className="transition group-hover:translate-x-1">→</span>
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* OFFERINGS */}
      {niche.offerings && !isHidden(niche, "offerings") && (
        <Offerings niche={niche} wa={wa} btnPrimary={btnPrimary} display={display} sectionKicker={sectionKicker} wrap={wrap} />
      )}

      {/* WHY */}
      {!isHidden(niche, "why") && (
        <section id="sobre" className="scroll-mt-20 bg-[var(--d-surface)] py-16 sm:py-24">
          <div className={`${wrap} grid items-center gap-10 sm:gap-16 lg:grid-cols-2`}>
            <div className="relative order-2 lg:order-1">
              <div className="group overflow-hidden rounded-[24px] sm:rounded-[28px]">
                <img
                  src={imageUrl(niche.why.image ?? "", 1200)}
                  alt=""
                  className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105 sm:aspect-[4/4.3]"
                />
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <div className={sectionKicker}>{niche.why.kicker}</div>
              <h2 className={`mt-3 ${h2Size} leading-[1.06] ${display}`}>{niche.why.title}</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-[var(--d-muted)] sm:mt-5 sm:text-[17px]">{niche.why.text}</p>
              <ul className="mt-7 grid gap-3 sm:mt-9 sm:gap-4">
                {niche.why.points.map(pt => (
                  <li key={pt} className="flex items-start gap-3.5 rounded-2xl bg-[var(--d-bg)] p-4 ring-1 ring-[var(--d-line)]">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--p)] text-[var(--p-ink)]">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    <span className="text-[15px] sm:text-[15.5px]">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* STEPS */}
      {!isHidden(niche, "steps") && niche.steps.length > 0 && (
        <section className="py-16 sm:py-24">
          <div className={wrap}>
            <div className="mx-auto max-w-2xl text-center">
              <div className={sectionKicker}>{niche.labels.steps.kicker}</div>
              <h2 className={`mt-3 ${h2Size} leading-[1.05] ${display}`}>{niche.labels.steps.title}</h2>
            </div>
            <div className="relative mt-10 grid gap-8 sm:mt-16 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
              <div className="absolute left-0 right-0 top-8 hidden h-px bg-[var(--d-line)] lg:block" />
              {niche.steps.slice(0, 4).map((s, i) => (
                <div key={s.title} className="relative flex gap-5 sm:block">
                  <div className="relative grid size-14 shrink-0 place-items-center rounded-full border border-[var(--d-line)] bg-[var(--d-bg)] sm:size-16">
                    <span className={`text-[26px] text-[var(--p-txt)] sm:text-[30px] ${display}`}>{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div>
                    <h3 className="text-[18px] font-semibold sm:mt-6 sm:text-[19px]">{s.title}</h3>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--d-muted)] sm:mt-2 sm:text-[15px]">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GALLERY */}
      {!isHidden(niche, "gallery") && niche.gallery.length > 0 && (
        <section className="pb-16 sm:pb-24">
          <div className={wrap}>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-4 md:grid-rows-2">
              <div className="group overflow-hidden rounded-[20px] sm:rounded-[22px] md:col-span-2 md:row-span-2">
                <img
                  src={imageUrl(niche.image, 1400)}
                  alt=""
                  className="aspect-[4/3] h-full w-full object-cover transition duration-700 group-hover:scale-105 md:aspect-auto"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:contents">
                <div className="group overflow-hidden rounded-[20px] sm:rounded-[22px]">
                  <img src={imageUrl(niche.gallery[0], 1000)} alt="" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
                </div>
                <div className="group overflow-hidden rounded-[20px] sm:rounded-[22px]">
                  <img src={imageUrl(niche.gallery[1] ?? niche.image, 1000)} alt="" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
                </div>
              </div>
              <div className="group relative overflow-hidden rounded-[20px] sm:rounded-[22px] md:col-span-2">
                <img
                  src={imageUrl(niche.gallery[2] ?? niche.image, 1200)}
                  alt=""
                  className="aspect-[16/10] h-full w-full object-cover transition duration-700 group-hover:scale-105 sm:aspect-[16/7]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/45 to-transparent" />
                <p className={`absolute bottom-4 left-4 max-w-[85%] text-[20px] leading-tight text-white sm:bottom-5 sm:left-6 sm:text-[24px] ${display}`}>
                  {niche.brand.name} · <em>{niche.brand.slogan}</em>
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* PORTFÓLIO */}
      {!isHidden(niche, "portfolio") && <Portfolio niche={niche} display={display} sectionKicker={sectionKicker} resolve={props.resolve} />}

      {/* TESTIMONIALS */}
      {!isHidden(niche, "testimonials") && niche.testimonials.length > 0 && (
        <section id="depoimentos" className="overflow-hidden border-t border-[var(--d-line)] bg-[var(--d-surface)] py-16 sm:py-24">
          <div className={`${wrap} mb-10 flex flex-col gap-5 sm:mb-14 lg:flex-row lg:items-end lg:justify-between`}>
            <div className="max-w-2xl">
              <div className={sectionKicker}>{niche.labels.testimonials.kicker}</div>
              <h2 className={`mt-3 ${h2Size} leading-[1.05] ${display}`}>{niche.labels.testimonials.title}</h2>
            </div>
            <div className="flex items-center gap-2 text-[14.5px] text-[var(--d-muted)]">
              <span className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-[var(--p-txt)] text-[var(--p-txt)]" />
                ))}
              </span>
              {ratingOf(niche)} de avaliação média
            </div>
          </div>
          <div className="demo-marquee relative" data-paused={embedded ? "true" : undefined}>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--d-surface)] to-transparent sm:w-24" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--d-surface)] to-transparent sm:w-24" />
            <div className="demo-marquee-track flex w-max gap-4 px-4 sm:gap-5 sm:px-5">
              {[...niche.testimonials, ...niche.testimonials, ...niche.testimonials].map((t, i) => (
                <figure
                  key={`${t.name}-${i}`}
                  className="flex w-[272px] shrink-0 flex-col rounded-[22px] bg-[var(--d-bg)] p-6 ring-1 ring-[var(--d-line)] sm:w-[360px] sm:p-7"
                >
                  <div className="flex items-center justify-between">
                    <Quote className="size-7 text-[var(--p-txt)] sm:size-8" />
                    <span className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, k) => (
                        <Star key={k} className="size-3.5 fill-[var(--p-txt)] text-[var(--p-txt)]" />
                      ))}
                    </span>
                  </div>
                  <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed sm:mt-5 sm:text-[16px]">{t.text}</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--d-line)] pt-5">
                    <span className="grid size-11 place-items-center rounded-full bg-[var(--p-soft)] text-[15px] font-semibold text-[var(--p-txt)]">
                      {t.name
                        .split(" ")
                        .map(w => w[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold">{t.name}</span>
                      <span className="block text-[13px] text-[var(--d-muted)]">{t.role}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {!isHidden(niche, "faq") && niche.faq.length > 0 && (
        <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
          <div className={`${wrap} grid gap-10 sm:gap-14 lg:grid-cols-[1fr_1.3fr]`}>
            <div>
              <div className={sectionKicker}>{niche.labels.faq.kicker}</div>
              <h2 className={`mt-3 ${h2Size} leading-[1.05] ${display}`}>{niche.labels.faq.title}</h2>
              <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-[var(--d-muted)] sm:mt-5 sm:text-[16px]">{niche.labels.faq.text}</p>
              <a href={wa()} target="_blank" rel="noreferrer" className={`${btnPrimary} mt-7 sm:mt-8`}>
                <WhatsAppIcon className="size-4" />
                Conversar agora
              </a>
            </div>
            <div className="divide-y divide-[var(--d-line)] border-y border-[var(--d-line)]">
              {niche.faq.map(f => (
                <FaqItem key={f.q} q={f.q} a={f.a} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      {!isHidden(niche, "cta") && (
        <section className="px-4 pb-16 sm:pb-24">
          <div className={`${wrap} relative overflow-hidden rounded-[28px] bg-[var(--p)] px-6 py-12 text-center text-[var(--p-ink)] sm:rounded-[36px] sm:px-16 sm:py-20`}>
            <div className="pointer-events-none absolute -right-20 -top-20 size-60 rounded-full border-[32px] border-[var(--p-ink)]/10 sm:size-72 sm:border-[40px]" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full border-[40px] border-[var(--p-ink)]/10 sm:size-80 sm:border-[48px]" />
            <h2 className={`relative mx-auto max-w-3xl text-[clamp(1.9rem,6.5vw,3.75rem)] leading-[1.02] ${display}`}>{niche.labels.cta.title}</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-[16px] opacity-80 sm:mt-5 sm:text-[17px]">{niche.labels.cta.text}</p>
            <a
              href={wa()}
              target="_blank"
              rel="noreferrer"
              className="relative mt-8 inline-flex items-center gap-2.5 rounded-full bg-[var(--d-ink)] px-6 py-3.5 text-[14.5px] font-semibold text-[var(--d-bg)] transition hover:scale-[1.03] sm:mt-9 sm:px-7 sm:py-4 sm:text-[15px]"
            >
              <WhatsAppIcon className="size-5" />
              {niche.labels.cta.button}
            </a>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className={`${p.dark ? "border-t border-[var(--d-line)] bg-[var(--d-surface)] text-[var(--d-ink)]" : "bg-[var(--d-ink)] text-[var(--d-bg)]"}`}>
        <div className={`${wrap} grid gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]`}>
          <div>
            <div className="flex items-center gap-3">
              <Logo />
              <span className={`text-[19px] sm:text-[20px] ${display}`}>{niche.brand.name}</span>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed opacity-65 sm:mt-5 sm:text-[14.5px]">{niche.summary}</p>
            {niche.contact.instagram && (
              <a
                href={niche.contact.instagram.startsWith("http") ? niche.contact.instagram : `https://instagram.com/${niche.contact.instagram.replace("@", "")}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-[14px] font-semibold opacity-80 hover:opacity-100"
              >
                <Instagram className="size-4" /> {niche.contact.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "")}
              </a>
            )}
          </div>
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-50">Endereço</div>
            <p className="mt-3 text-[14.5px] leading-relaxed opacity-85">
              {niche.contact.address}
              <br />
              {niche.contact.city}
            </p>
            {niche.contact.mapsUrl && (
              <a href={niche.contact.mapsUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--p-txt)]">
                <MapPin className="size-4" /> Ver no mapa
              </a>
            )}
          </div>
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-50">Horário</div>
            <p className="mt-3 text-[14.5px] leading-relaxed opacity-85">{niche.contact.hours}</p>
          </div>
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-50">Contato</div>
            <a href={wa()} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-[14.5px] font-semibold text-[var(--p-txt)]">
              <WhatsAppIcon className="size-4" />
              Falar no WhatsApp
            </a>
            {niche.contact.email && (
              <a href={`mailto:${niche.contact.email}`} className="mt-2 flex items-center gap-2 break-all text-[14px] opacity-80 hover:opacity-100">
                <Mail className="size-4 shrink-0" /> {niche.contact.email}
              </a>
            )}
          </div>
        </div>
        <div className={`${wrap} flex flex-col gap-2 border-t border-current/10 py-6 text-[12.5px] opacity-50 sm:flex-row sm:justify-between`}>
          <span>
            © {new Date().getFullYear()} {niche.brand.name}. Todos os direitos reservados.
          </span>
          <span>{niche.labels.footer}</span>
        </div>
      </footer>

      {/* FLOATING WHATSAPP */}
      {!embedded && (
        <a
          href={wa()}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar no WhatsApp"
          className="fixed bottom-[5.25rem] right-4 z-40 grid size-[52px] place-items-center rounded-full bg-[#25D366] text-white shadow-[0_16px_40px_-10px_rgba(37,211,102,0.7)] transition hover:scale-110 sm:right-6 sm:size-14 md:bottom-6"
        >
          <WhatsAppIcon className="size-6 sm:size-7" />
          <span className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-white bg-[var(--p)]" />
        </a>
      )}
    </div>
  );
}

function Portfolio({
  niche,
  display,
  sectionKicker,
  resolve,
}: {
  niche: Resolved;
  display: string;
  sectionKicker: string;
  resolve?: ImageResolver;
}) {
  const base = portfolioImages(niche as Niche);
  const images = resolve ? base.map(img => resolve(img, img)) : base;
  const loop = [...images, ...images];
  const sizes = [
    "h-[300px] w-[210px] sm:h-[420px] sm:w-[300px]",
    "h-[300px] w-[290px] sm:h-[420px] sm:w-[440px]",
    "h-[300px] w-[240px] sm:h-[420px] sm:w-[360px]",
  ];
  return (
    <section id="portfolio" className="relative overflow-hidden border-t border-[var(--d-line)] bg-[var(--d-bg)] py-16 sm:py-24">
      <div className="mx-auto mb-8 flex w-full max-w-[1200px] flex-col gap-4 px-5 sm:mb-12 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-10">
        <div>
          <div className={sectionKicker}>{niche.labels.portfolio.kicker}</div>
          <h2 className={`mt-3 text-[clamp(2rem,6.4vw,3.375rem)] leading-[1.05] ${display}`}>{niche.labels.portfolio.title}</h2>
        </div>
        <p className="max-w-sm text-[15px] leading-relaxed text-[var(--d-muted)] sm:text-[15.5px]">{niche.labels.portfolio.text}</p>
      </div>
      <div className="demo-marquee demo-marquee-slow relative">
        <div className="demo-marquee-track flex w-max gap-4 sm:gap-5">
          {loop.map((id, i) => (
            <figure key={`${id.slice(-16)}-${i}`} className={`group relative shrink-0 overflow-hidden rounded-[20px] ring-1 ring-[var(--d-line)] sm:rounded-[24px] ${sizes[i % 3]}`}>
              <img src={imageUrl(id, 900)} alt="" className="size-full object-cover transition duration-[1200ms] ease-out group-hover:scale-110" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent opacity-70 transition group-hover:opacity-100" />
              <figcaption className="absolute bottom-4 left-5 translate-y-2 text-white opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 sm:bottom-5 sm:left-6">
                <span className="block text-[11px] uppercase tracking-[0.18em] opacity-70">{niche.shortName}</span>
                <span className={`block text-[20px] sm:text-[22px] ${display}`}>
                  {String((i % images.length) + 1).padStart(2, "0")} · {niche.brand.name}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-1">
      <button type="button" onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between gap-5 py-5 text-left text-[16px] font-semibold sm:gap-6 sm:py-6 sm:text-[17px]">
        {q}
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--p-soft)] text-[var(--p-txt)]">
          {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
        </span>
      </button>
      {open && <p className="pb-5 pr-6 text-[14.5px] leading-relaxed text-[var(--d-muted)] sm:pb-6 sm:pr-12 sm:text-[15.5px]">{a}</p>}
    </div>
  );
}

function Offerings({
  niche,
  wa,
  btnPrimary,
  display,
  sectionKicker,
  wrap,
}: {
  niche: Resolved;
  wa: (m?: string) => string;
  btnPrimary: string;
  display: string;
  sectionKicker: string;
  wrap: string;
}) {
  const o = niche.offerings!;
  const Heading = (
    <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
      <div className={sectionKicker}>{o.kicker}</div>
      <h2 className={`mt-3 text-[clamp(2rem,6.4vw,3.375rem)] leading-[1.05] ${display}`}>{o.title}</h2>
      {o.subtitle && <p className="mt-3 text-[15.5px] text-[var(--d-muted)] sm:mt-4 sm:text-[16px]">{o.subtitle}</p>}
    </div>
  );

  return (
    <section id="valores" className="relative scroll-mt-20 overflow-hidden bg-[var(--d-surface)] py-16 sm:py-24">
      <div className={wrap}>
        {Heading}
        {o.variant === "plans" && (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {o.items.map(it => (
              <div
                key={it.name}
                className={`relative flex flex-col rounded-[24px] p-6 sm:p-7 ${
                  it.highlight ? "bg-[var(--p)] text-[var(--p-ink)] shadow-[0_30px_60px_-30px_var(--p)] lg:-translate-y-3" : "bg-[var(--d-bg)] ring-1 ring-[var(--d-line)]"
                }`}
              >
                {it.tag && (
                  <span
                    className={`absolute right-5 top-5 rounded-full px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wide ${
                      it.highlight ? "bg-[var(--p-ink)] text-[var(--p-txt)]" : "bg-[var(--p-soft)] text-[var(--p-txt)]"
                    }`}
                  >
                    {it.tag}
                  </span>
                )}
                <div className="pr-20 text-[17px] font-semibold">{it.name}</div>
                <p className={`mt-2 min-h-[48px] text-[14px] leading-relaxed ${it.highlight ? "opacity-80" : "text-[var(--d-muted)]"}`}>{it.desc}</p>
                <div className="mt-5">
                  <span className={`text-[38px] leading-none sm:text-[42px] ${display}`}>{it.price}</span>
                  {it.period && <span className={`ml-2 text-[13px] ${it.highlight ? "opacity-75" : "text-[var(--d-muted)]"}`}>{it.period}</span>}
                </div>
                <a
                  href={wa(`Olá! Tenho interesse em: ${it.name}.`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-6 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[14.5px] font-semibold transition sm:mt-7 ${
                    it.highlight ? "bg-[var(--p-ink)] text-[var(--p-txt)] hover:opacity-90" : "bg-[var(--d-surface)] hover:bg-[var(--p)] hover:text-[var(--p-ink)]"
                  }`}
                >
                  <WhatsAppIcon className="size-4" />
                  Quero este
                </a>
              </div>
            ))}
          </div>
        )}
        {o.variant === "menu" && (
          <div className="grid gap-x-14 gap-y-1 md:grid-cols-2">
            {o.items.map(it => (
              <a key={it.name} href={wa(`Olá! Quero pedir: ${it.name}.`)} target="_blank" rel="noreferrer" className="group flex items-start gap-4 rounded-2xl p-4 transition hover:bg-[var(--d-bg)] sm:gap-5 sm:p-5">
                <div className="min-w-0 flex-1 border-b border-dashed border-[var(--d-line)] pb-4 sm:pb-5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-[17px] font-semibold sm:text-[19px]">{it.name}</span>
                    {it.tag && <span className="rounded-full bg-[var(--p-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--p-txt)]">{it.tag}</span>}
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--d-muted)] sm:text-[14.5px]">{it.desc}</p>
                </div>
                <div className="shrink-0 pt-1 text-right">
                  <div className={`text-[19px] text-[var(--p-txt)] sm:text-[22px] ${display}`}>{it.price}</div>
                  {it.period && <div className="text-[12px] text-[var(--d-muted)]">{it.period}</div>}
                </div>
              </a>
            ))}
          </div>
        )}
        {o.variant === "list" && (
          <div className="mx-auto grid max-w-4xl gap-3">
            {o.items.map(it => (
              <a
                key={it.name}
                href={wa(`Olá! Tenho interesse em: ${it.name}.`)}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-4 rounded-[20px] bg-[var(--d-bg)] p-5 ring-1 ring-[var(--d-line)] transition hover:ring-[var(--p)] sm:gap-6 sm:p-6"
              >
                <span className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-[var(--p-soft)] text-[var(--p-txt)] sm:grid">
                  <Check className="size-5" strokeWidth={2.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[17px] font-semibold sm:text-[18px]">{it.name}</div>
                  <p className="mt-1 text-[14px] text-[var(--d-muted)] sm:text-[14.5px]">{it.desc}</p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[10.5px] uppercase tracking-wide text-[var(--d-muted)] sm:text-[11px]">a partir de</div>
                  <div className={`text-[19px] text-[var(--p-txt)] sm:text-[22px] ${display}`}>{it.price.replace(/^a partir de\s*/i, "")}</div>
                </div>
              </a>
            ))}
          </div>
        )}
        {o.variant === "cards" && (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {o.items.map((it, i) => (
              <a
                key={it.name}
                href={wa(`Olá! Tenho interesse em: ${it.name}.`)}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-[24px] bg-[var(--d-bg)] ring-1 ring-[var(--d-line)] transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(0,0,0,0.5)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src={imageUrl(niche.gallery[i % Math.max(1, niche.gallery.length)] ?? niche.image, 800)}
                    alt=""
                    className="size-full object-cover transition duration-700 ease-out group-hover:scale-110"
                  />
                  {it.tag && <span className="absolute left-4 top-4 rounded-full bg-[var(--d-bg)]/90 px-3 py-1 text-[11.5px] font-semibold text-[var(--p-txt)] backdrop-blur">{it.tag}</span>}
                </div>
                <div className="p-6">
                  <div className="text-[18px] font-semibold">{it.name}</div>
                  <p className="mt-1.5 min-h-[42px] text-[14px] leading-relaxed text-[var(--d-muted)]">{it.desc}</p>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-wide text-[var(--d-muted)]">a partir de</div>
                      <div className={`text-[24px] text-[var(--p-txt)] ${display}`}>{it.price.replace(/^a partir de\s*/i, "")}</div>
                    </div>
                    <span className="grid size-10 place-items-center rounded-full bg-[var(--p-soft)] text-[var(--p-txt)] transition group-hover:bg-[var(--p)] group-hover:text-[var(--p-ink)]">
                      <ChevronDown className="size-5 -rotate-90" />
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
        <div className="mt-10 text-center sm:mt-12">
          <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
            <WhatsAppIcon className="size-4" />
            Pedir orçamento no WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

export function DemoWrapper({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}
