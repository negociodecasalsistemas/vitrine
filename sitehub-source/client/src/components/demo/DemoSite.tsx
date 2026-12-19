import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Menu as MenuIcon, Plus, Quote, Star, Minus } from "lucide-react";
import type { Niche } from "@/data/types";
import { imageUrl } from "@/data/types";
import { paletteVars, type Palette } from "@/data/palettes";
import { applySiteContent, type SiteContent } from "@shared/siteContent";
import { whatsappLink } from "@/config";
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
  /** WhatsApp específico (site comprado). Padrão: número global da configuração. */
  whatsapp?: string;
  /** Personalizações feitas pelo dono no painel. */
  content?: SiteContent | null;
  /** Produto aberto na subpágina do modelo de loja. */
  productId?: string;
};

const ratingOf = (n: Niche) => (/^\d[,.]\d$/.test(n.stats[1]?.value ?? "") ? n.stats[1].value : "5,0");

export default function DemoSite(props: Props) {
  const niche = applySiteContent(props.niche, props.content);
  const p = props.palette;
  const embedded = props.embedded ?? false;
  const whatsapp = props.whatsapp;
  const wa = (msg?: string) => whatsappLink(msg ?? niche.whatsappMessage, whatsapp || undefined);
  const initial = niche.brand.name.trim().charAt(0).toUpperCase();

  if (niche.slug === "loja-de-roupas") {
    return <FashionStoreDemo niche={niche} palette={p} whatsapp={whatsapp} productId={props.productId} embedded={embedded} />;
  }

  const btnPrimary =
    (p.id === "branco" ? "ring-1 ring-[var(--d-ink)]/15 " : "") +
    "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--p)] px-6 py-3.5 text-[15px] font-semibold text-[var(--p-ink)] shadow-[0_10px_30px_-12px_var(--p)] transition hover:bg-[var(--p-deep)] hover:-translate-y-0.5";
  const btnGhost =
    "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--d-line)] bg-transparent px-6 py-3.5 text-[15px] font-semibold text-[var(--d-ink)] transition hover:bg-[var(--d-surface)]";
  const eyebrow =
    "inline-flex items-center gap-2 rounded-full border border-[var(--d-line)] bg-[var(--p-soft)] px-3.5 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[var(--p-txt)] ring-1 ring-[var(--p-txt)]/15";
  const sectionKicker = "text-[12.5px] font-semibold uppercase tracking-[0.18em] text-[var(--p-txt)]";
  const display = "font-display font-normal tracking-[-0.01em]";
  const wrap = "mx-auto w-full max-w-[1200px] px-6 lg:px-10";

  const immersive = niche.layout === "immersive";
  const centered = niche.layout === "centered";
  const editorial = niche.layout === "editorial";

  const headerText = immersive ? "text-white" : "text-[var(--d-ink)]";

  return (
    <div style={paletteVars(p)} className="font-sans antialiased selection:bg-[var(--p)] selection:text-[var(--p-ink)]" data-demo>
      {/* HEADER */}
      <header
        className={`${embedded ? "relative" : immersive ? "absolute inset-x-0 top-0 z-30" : "sticky top-0 z-30 border-b border-[var(--d-line)] backdrop-blur-xl"} ${headerText}`}
        style={!immersive ? { background: p.dark ? "color-mix(in srgb, var(--d-bg) 82%, transparent)" : "rgba(255,255,255,0.82)" } : undefined}
      >
        <div className={`${wrap} flex h-[72px] items-center justify-between gap-4`}>
          <a href="#inicio" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--p)] text-lg font-semibold text-[var(--p-ink)]">
              <span className={display}>{initial}</span>
            </span>
            <span className="leading-tight">
              <span className={`block text-[19px] ${display}`}>{niche.brand.name}</span>
              <span className={`hidden text-[11px] uppercase tracking-[0.16em] sm:block ${immersive ? "text-white/60" : "text-[var(--d-muted)]"}`}>
                {niche.brand.slogan}
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 text-[14.5px] font-medium lg:flex">
            {[
              ["Início", "#inicio"],
              ["Serviços", "#servicos"],
              [niche.offerings ? "Valores" : "Sobre", niche.offerings ? "#valores" : "#sobre"],
              ["Depoimentos", "#depoimentos"],
              ["Dúvidas", "#faq"],
            ].map(([label, href]) => (
              <a key={href} href={href} className="opacity-75 transition hover:opacity-100">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href={wa()} target="_blank" rel="noreferrer" className={immersive ? `${btnPrimary} !px-5 !py-2.5 text-sm` : `${btnPrimary} !px-5 !py-2.5 text-sm`}>
              <WhatsAppIcon className="size-4" />
              <span className="hidden sm:inline">{niche.hero.cta}</span>
            </a>
            <span className="hidden lg:inline-flex"><MenuIcon className="size-5 opacity-60" /></span>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section id="inicio" className="relative overflow-hidden">
        {immersive ? (
          <div className="relative flex min-h-[94vh] items-end pb-20 pt-40">
            <img src={imageUrl(niche.image, 2000)} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />
            <div className={`${wrap} relative grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end text-white`}>
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] backdrop-blur">
                  <span className="size-1.5 rounded-full bg-[var(--p)]" />
                  {niche.hero.eyebrow}
                </span>
                <h1 className={`mt-6 text-[56px] leading-[0.98] sm:text-[72px] lg:text-[92px] ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/75">{niche.hero.subtitle}</p>
                <div className="mt-9 flex flex-wrap gap-3">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a href="#servicos" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-white/10">
                    {niche.hero.secondaryCta}
                  </a>
                </div>
              </div>
              <ul className="flex flex-col gap-3 lg:pb-3">
                {niche.hero.badges.map(b => (
                  <li key={b} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-[14.5px] backdrop-blur">
                    <span className="grid size-6 place-items-center rounded-full bg-[var(--p)] text-[var(--p-ink)]">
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
            <div className="relative pt-20 pb-14 text-center">
              <div className="mx-auto max-w-4xl px-6">
                <span className={eyebrow}>{niche.hero.eyebrow}</span>
                <h1 className={`mt-7 text-[52px] leading-[1.0] sm:text-[68px] lg:text-[84px] ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-[var(--d-muted)]">{niche.hero.subtitle}</p>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a href="#servicos" className={btnGhost}>{niche.hero.secondaryCta}</a>
                </div>
                <div className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3">
                  {niche.hero.badges.map(b => (
                    <span key={b} className="flex items-center gap-2 text-[14px] text-[var(--d-muted)]">
                      <Check className="size-4 text-[var(--p-txt)]" strokeWidth={3} />
                      {b}
                    </span>
                  ))}
                </div>
              </div>
              <div className={`${wrap} mt-14`}>
                <div className="relative">
                  <img src={imageUrl(niche.image, 2000)} alt="" className="aspect-[21/9] w-full rounded-[28px] object-cover shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)]" />
                  <div className="absolute -bottom-7 left-8 flex items-center gap-4 rounded-2xl bg-[var(--d-bg)] px-5 py-4 shadow-xl ring-1 ring-[var(--d-line)]">
                    <span className={`text-3xl text-[var(--p-txt)] ${display}`}><AnimatedNumber value={niche.stats[0].value} /></span>
                    <span className="max-w-[130px] text-[13px] leading-snug text-[var(--d-muted)]">{niche.stats[0].label}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative">
            <div className="pointer-events-none absolute -left-40 top-10 size-[520px] rounded-full bg-[var(--p-soft)] blur-3xl opacity-70" />
            <div className={`${wrap} relative grid items-center gap-14 pt-16 pb-24 lg:grid-cols-[1.05fr_1fr] lg:pt-24`}>
              <div>
                <span className={eyebrow}>{niche.hero.eyebrow}</span>
                <h1 className={`mt-7 text-[50px] leading-[1.02] sm:text-[62px] lg:text-[76px] ${editorial ? "lg:text-[84px]" : ""} ${display}`}>
                  {niche.hero.title} <em className="text-[var(--p-txt)]">{niche.hero.highlight}</em>
                </h1>
                <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-[var(--d-muted)]">{niche.hero.subtitle}</p>
                <div className="mt-9 flex flex-wrap gap-3">
                  <a href={wa()} target="_blank" rel="noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="size-4" />
                    {niche.hero.cta}
                  </a>
                  <a href="#servicos" className={btnGhost}>{niche.hero.secondaryCta}</a>
                </div>
                <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-[var(--d-line)] pt-7">
                  {niche.hero.badges.map(b => (
                    <li key={b} className="flex items-center gap-2 text-[14px] text-[var(--d-muted)]">
                      <Check className="size-4 text-[var(--p-txt)]" strokeWidth={3} />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div className="absolute -right-5 -top-5 hidden size-full rounded-[30px] border border-[var(--p-txt)]/35 sm:block" />
                <div className="absolute -left-6 -bottom-6 size-40 rounded-full bg-[var(--p-soft)]" />
                <img
                  src={imageUrl(niche.image, 1400)}
                  alt=""
                  className={`relative w-full rounded-[30px] object-cover shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)] ${editorial ? "aspect-[4/5]" : "aspect-[5/5.4]"}`}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* STATS */}
      <section className="border-y border-[var(--d-line)] bg-[var(--d-surface)]">
        <div className={`${wrap} grid grid-cols-3 divide-x divide-[var(--d-line)] py-10`}>
          {niche.stats.map(s => (
            <div key={s.label} className="px-4 text-center first:pl-0 last:pr-0 sm:px-8">
              <div className={`text-[34px] leading-none text-[var(--p-txt)] sm:text-[48px] ${display}`}><AnimatedNumber value={s.value} /></div>
              <div className="mt-2 text-[13px] text-[var(--d-muted)] sm:text-[14px]">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section id="servicos" className="py-24">
        <div className={wrap}>
          <div className="mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className={sectionKicker}>O que fazemos</div>
              <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[54px] ${display}`}>Serviços pensados para {niche.shortName.toLowerCase()}</h2>
            </div>
            <a href={wa()} target="_blank" rel="noreferrer" className={btnGhost}>
              <WhatsAppIcon className="size-4" />
              Tirar dúvidas
            </a>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {niche.services.map(s => {
              const Icon = iconFor(s.icon);
              return (
                <a
                  key={s.title}
                  href={wa(`Olá! Gostaria de saber mais sobre ${s.title}.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-[22px] border border-[var(--d-line)] bg-[var(--d-bg)] p-7 transition hover:-translate-y-1 hover:border-[var(--p)] hover:shadow-[0_24px_50px_-30px_var(--p)]"
                >
                  <div className="flex items-start justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-[var(--p-soft)] text-[var(--p-txt)] transition group-hover:bg-[var(--p)] group-hover:text-[var(--p-ink)]">
                      <Icon className="size-6" />
                    </span>
                    {s.meta && <span className="rounded-full bg-[var(--d-surface)] px-3 py-1 text-[12px] font-medium text-[var(--d-muted)]">{s.meta}</span>}
                  </div>
                  <h3 className="mt-6 text-[21px] font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--d-muted)]">{s.desc}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--p-txt)]">
                    Falar no WhatsApp <span className="transition group-hover:translate-x-1">→</span>
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* OFFERINGS */}
      {niche.offerings && <Offerings niche={niche} wa={wa} btnPrimary={btnPrimary} display={display} sectionKicker={sectionKicker} wrap={wrap} />}

      {/* WHY */}
      <section id="sobre" className="bg-[var(--d-surface)] py-24">
        <div className={`${wrap} grid items-center gap-16 lg:grid-cols-2`}>
          <div className="relative order-2 lg:order-1">
            <div className="group overflow-hidden rounded-[28px]">
              <img src={imageUrl(niche.gallery[0], 1200)} alt="" className="aspect-[4/4.3] w-full object-cover transition duration-700 group-hover:scale-105" />
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <div className={sectionKicker}>{niche.why.kicker}</div>
            <h2 className={`mt-3 text-[40px] leading-[1.06] sm:text-[52px] ${display}`}>{niche.why.title}</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-[var(--d-muted)]">{niche.why.text}</p>
            <ul className="mt-9 grid gap-4">
              {niche.why.points.map(pt => (
                <li key={pt} className="flex items-start gap-3.5 rounded-2xl bg-[var(--d-bg)] p-4 ring-1 ring-[var(--d-line)]">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--p)] text-[var(--p-ink)]">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <span className="text-[15.5px]">{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="py-24">
        <div className={wrap}>
          <div className="mx-auto max-w-2xl text-center">
            <div className={sectionKicker}>Como funciona</div>
            <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[54px] ${display}`}>Simples do primeiro contato à entrega</h2>
          </div>
          <div className="relative mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="absolute left-0 right-0 top-8 hidden h-px bg-[var(--d-line)] lg:block" />
            {niche.steps.map((s, i) => (
              <div key={s.title} className="relative">
                <div className="relative grid size-16 place-items-center rounded-full border border-[var(--d-line)] bg-[var(--d-bg)]">
                  <span className={`text-[30px] text-[var(--p-txt)] ${display}`}>{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-6 text-[19px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--d-muted)]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section className="pb-24">
        <div className={wrap}>
          <div className="grid gap-4 md:grid-cols-4 md:grid-rows-2">
            <div className="group overflow-hidden rounded-[22px] md:col-span-2 md:row-span-2">
              <img src={imageUrl(niche.image, 1400)} alt="" className="aspect-[16/10] h-full w-full object-cover transition duration-700 group-hover:scale-105 md:aspect-auto" />
            </div>
            <div className="group overflow-hidden rounded-[22px]">
              <img src={imageUrl(niche.gallery[0], 1000)} alt="" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
            </div>
            <div className="group overflow-hidden rounded-[22px]">
              <img src={imageUrl(niche.gallery[1], 1000)} alt="" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
            </div>
            <div className="group relative overflow-hidden rounded-[22px] md:col-span-2">
              <img src={imageUrl(niche.gallery[2] ?? niche.image, 1200)} alt="" className="aspect-[16/7] h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/45 to-transparent" />
              <p className={`absolute bottom-5 left-6 max-w-sm text-[24px] leading-tight text-white ${display}`}>
                {niche.brand.name} · <em>{niche.brand.slogan}</em>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PORTFÓLIO */}
      <Portfolio niche={niche} display={display} sectionKicker={sectionKicker} />

      {/* TESTIMONIALS */}
      <section id="depoimentos" className="overflow-hidden border-t border-[var(--d-line)] bg-[var(--d-surface)] py-24">
        <div className={`${wrap} mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between`}>
          <div className="max-w-2xl">
            <div className={sectionKicker}>Depoimentos</div>
            <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[54px] ${display}`}>Quem confia, indica</h2>
          </div>
          <div className="flex items-center gap-2 text-[15px] text-[var(--d-muted)]">
            <span className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-[var(--p-txt)] text-[var(--p-txt)]" />
              ))}
            </span>
            {ratingOf(niche)} de avaliação média
          </div>
        </div>
        <div className="demo-marquee relative" data-paused={embedded ? "true" : undefined}>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[var(--d-surface)] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[var(--d-surface)] to-transparent" />
          <div className="demo-marquee-track flex w-max gap-5 px-5">
            {[...niche.testimonials, ...niche.testimonials, ...niche.testimonials].map((t, i) => (
              <figure key={`${t.name}-${i}`} className="flex w-[360px] shrink-0 flex-col rounded-[22px] bg-[var(--d-bg)] p-7 ring-1 ring-[var(--d-line)]">
                <div className="flex items-center justify-between">
                  <Quote className="size-8 text-[var(--p-txt)]" />
                  <span className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, k) => (
                      <Star key={k} className="size-3.5 fill-[var(--p-txt)] text-[var(--p-txt)]" />
                    ))}
                  </span>
                </div>
                <blockquote className="mt-5 flex-1 text-[16px] leading-relaxed">{t.text}</blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-[var(--d-line)] pt-5">
                  <span className="grid size-11 place-items-center rounded-full bg-[var(--p-soft)] text-[15px] font-semibold text-[var(--p-txt)]">
                    {t.name.split(" ").map(w => w[0]).slice(0, 2).join("")}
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

      {/* FAQ */}
      <section id="faq" className="py-24">
        <div className={`${wrap} grid gap-14 lg:grid-cols-[1fr_1.3fr]`}>
          <div>
            <div className={sectionKicker}>Dúvidas frequentes</div>
            <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[52px] ${display}`}>Ainda com alguma dúvida?</h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-[var(--d-muted)]">
              Respondemos em poucos minutos pelo WhatsApp. Sem robôs, sem formulários longos.
            </p>
            <a href={wa()} target="_blank" rel="noreferrer" className={`${btnPrimary} mt-8`}>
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

      {/* CTA */}
      <section className="px-4 pb-24">
        <div className={`${wrap} relative overflow-hidden rounded-[36px] bg-[var(--p)] px-8 py-16 text-center text-[var(--p-ink)] sm:px-16 sm:py-20`}>
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full border-[40px] border-[var(--p-ink)]/10" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 size-80 rounded-full border-[48px] border-[var(--p-ink)]/10" />
          <h2 className={`relative mx-auto max-w-3xl text-[42px] leading-[1.02] sm:text-[60px] ${display}`}>
            {niche.brand.name} está a uma mensagem de você
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-[17px] opacity-80">
            Chame no WhatsApp e receba uma resposta personalizada em poucos minutos.
          </p>
          <a
            href={wa()}
            target="_blank"
            rel="noreferrer"
            className="relative mt-9 inline-flex items-center gap-2.5 rounded-full bg-[var(--d-ink)] px-7 py-4 text-[15px] font-semibold text-[var(--d-bg)] transition hover:scale-[1.03]"
          >
            <WhatsAppIcon className="size-5" />
            {niche.hero.cta} no WhatsApp
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className={`${p.dark ? "border-t border-[var(--d-line)] bg-[var(--d-surface)] text-[var(--d-ink)]" : "bg-[var(--d-ink)] text-[var(--d-bg)]"}`}>
        <div className={`${wrap} grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]`}>
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[var(--p)] text-lg text-[var(--p-ink)]">
                <span className={display}>{initial}</span>
              </span>
              <span className={`text-[20px] ${display}`}>{niche.brand.name}</span>
            </div>
            <p className="mt-5 max-w-xs text-[14.5px] leading-relaxed opacity-65">{niche.summary}</p>
          </div>
          <div>
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] opacity-50">Endereço</div>
            <p className="mt-3 text-[14.5px] leading-relaxed opacity-85">
              {niche.contact.address}
              <br />
              {niche.contact.city}
            </p>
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
          </div>
        </div>
        <div className={`${wrap} flex flex-col gap-2 border-t border-current/10 py-6 text-[13px] opacity-50 sm:flex-row sm:justify-between`}>
          <span>© {new Date().getFullYear()} {niche.brand.name}. Todos os direitos reservados.</span>
          <span>Site desenvolvido com estratégia. Conteúdo de demonstração.</span>
        </div>
      </footer>

      {/* FLOATING WHATSAPP */}
      {!embedded && (
        <a
          href={wa()}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar no WhatsApp"
          className="fixed bottom-24 right-5 z-40 grid size-14 md:bottom-6 md:right-6 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_16px_40px_-10px_rgba(37,211,102,0.7)] transition hover:scale-110"
        >
          <WhatsAppIcon className="size-7" />
          <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-white bg-[var(--p)]" />
        </a>
      )}
    </div>
  );
}

function Portfolio({ niche, display, sectionKicker }: { niche: Niche; display: string; sectionKicker: string }) {
  const images = portfolioImages(niche);
  const loop = [...images, ...images];
  return (
    <section id="portfolio" className="relative overflow-hidden border-t border-[var(--d-line)] bg-[var(--d-bg)] py-24">
      <div className="mx-auto mb-12 flex w-full max-w-[1200px] flex-col gap-4 px-6 lg:flex-row lg:items-end lg:justify-between lg:px-10">
        <div>
          <div className={sectionKicker}>Portfólio</div>
          <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[54px] ${display}`}>
            O nosso trabalho <em>em movimento</em>
          </h2>
        </div>
        <p className="max-w-sm text-[15.5px] leading-relaxed text-[var(--d-muted)]">
          Uma seleção de entregas e bastidores da {niche.brand.name}. Passe o mouse para pausar.
        </p>
      </div>
      <div className="demo-marquee demo-marquee-slow relative">
        <div className="demo-marquee-track flex w-max gap-5">
          {loop.map((id, i) => (
            <figure
              key={`${id}-${i}`}
              className={`group relative shrink-0 overflow-hidden rounded-[24px] ring-1 ring-[var(--d-line)] ${i % 3 === 0 ? "h-[420px] w-[300px]" : i % 3 === 1 ? "h-[420px] w-[440px]" : "h-[420px] w-[360px]"}`}
            >
              <img src={imageUrl(id, 900)} alt="" className="size-full object-cover transition duration-[1200ms] ease-out group-hover:scale-110" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent opacity-70 transition group-hover:opacity-100" />
              <figcaption className="absolute bottom-5 left-6 translate-y-2 text-white opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                <span className="block text-[11px] uppercase tracking-[0.18em] opacity-70">{niche.shortName}</span>
                <span className={`block text-[22px] ${display}`}>{String((i % images.length) + 1).padStart(2, "0")} · {niche.brand.name}</span>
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
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between gap-6 py-6 text-left text-[17px] font-semibold"
      >
        {q}
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--p-soft)] text-[var(--p-txt)]">
          {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
        </span>
      </button>
      {open && <p className="pb-6 pr-12 text-[15.5px] leading-relaxed text-[var(--d-muted)]">{a}</p>}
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
  niche: Niche;
  wa: (m?: string) => string;
  btnPrimary: string;
  display: string;
  sectionKicker: string;
  wrap: string;
}) {
  const o = niche.offerings!;
  const Heading = (
    <div className="mx-auto mb-14 max-w-2xl text-center">
      <div className={sectionKicker}>{o.kicker}</div>
      <h2 className={`mt-3 text-[42px] leading-[1.05] sm:text-[54px] ${display}`}>{o.title}</h2>
      {o.subtitle && <p className="mt-4 text-[16px] text-[var(--d-muted)]">{o.subtitle}</p>}
    </div>
  );

  return (
    <section id="valores" className="relative overflow-hidden bg-[var(--d-surface)] py-24">
      <div className={wrap}>
        {Heading}
        {o.variant === "plans" && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {o.items.map(it => (
              <div
                key={it.name}
                className={`relative flex flex-col rounded-[24px] p-7 transition ${
                  it.highlight ? "bg-[var(--p)] text-[var(--p-ink)] shadow-[0_30px_60px_-30px_var(--p)] lg:-translate-y-3" : "bg-[var(--d-bg)] ring-1 ring-[var(--d-line)]"
                }`}
              >
                {it.tag && (
                  <span className={`absolute right-5 top-5 rounded-full px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wide ${it.highlight ? "bg-[var(--p-ink)] text-[var(--p-txt)]" : "bg-[var(--p-soft)] text-[var(--p-txt)]"}`}>
                    {it.tag}
                  </span>
                )}
                <div className="text-[17px] font-semibold">{it.name}</div>
                <p className={`mt-2 min-h-[48px] text-[14px] leading-relaxed ${it.highlight ? "opacity-80" : "text-[var(--d-muted)]"}`}>{it.desc}</p>
                <div className="mt-5">
                  <span className={`text-[42px] leading-none ${display}`}>{it.price}</span>
                  {it.period && <span className={`ml-2 text-[13px] ${it.highlight ? "opacity-75" : "text-[var(--d-muted)]"}`}>{it.period}</span>}
                </div>
                <a
                  href={wa(`Olá! Tenho interesse em: ${it.name}.`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-7 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[14.5px] font-semibold transition ${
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
          <div className="grid gap-x-14 gap-y-2 md:grid-cols-2">
            {o.items.map(it => (
              <a
                key={it.name}
                href={wa(`Olá! Quero pedir: ${it.name}.`)}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start gap-5 rounded-2xl p-5 transition hover:bg-[var(--d-bg)]"
              >
                <div className="flex-1 border-b border-dashed border-[var(--d-line)] pb-5">
                  <div className="flex items-baseline gap-3">
                    <span className="text-[19px] font-semibold">{it.name}</span>
                    {it.tag && <span className="rounded-full bg-[var(--p-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--p-txt)]">{it.tag}</span>}
                  </div>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--d-muted)]">{it.desc}</p>
                </div>
                <div className="pt-1 text-right">
                  <div className={`text-[22px] text-[var(--p-txt)] ${display}`}>{it.price}</div>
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
                className="group flex items-center gap-6 rounded-[20px] bg-[var(--d-bg)] p-5 ring-1 ring-[var(--d-line)] transition hover:ring-[var(--p)] sm:p-6"
              >
                <span className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-[var(--p-soft)] text-[var(--p-txt)] sm:grid">
                  <Check className="size-5" strokeWidth={2.5} />
                </span>
                <div className="flex-1">
                  <div className="text-[18px] font-semibold">{it.name}</div>
                  <p className="mt-1 text-[14.5px] text-[var(--d-muted)]">{it.desc}</p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wide text-[var(--d-muted)]">a partir de</div>
                  <div className={`text-[22px] text-[var(--p-txt)] ${display}`}>{it.price.replace(/^a partir de\s*/i, "")}</div>
                </div>
              </a>
            ))}
          </div>
        )}
        {o.variant === "cards" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {o.items.map((it, i) => (
              <a
                key={it.name}
                href={wa(`Olá! Tenho interesse em: ${it.name}.`)}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-[24px] bg-[var(--d-bg)] ring-1 ring-[var(--d-line)] transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(0,0,0,0.5)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src={imageUrl(niche.gallery[i % niche.gallery.length], 800)} alt="" className="size-full object-cover transition duration-700 ease-out group-hover:scale-110" />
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
        <div className="mt-12 text-center">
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
