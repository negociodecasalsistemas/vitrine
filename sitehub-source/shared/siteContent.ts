/**
 * Conteúdo editável de um site (textos e referências de imagem).
 *
 * Imagens podem ser:
 *  - id do Unsplash (ex.: "1606811971618-4486d14f3f99")
 *  - URL completa (http/https) ou data URL (base64)
 *  - referência a um arquivo enviado: "@img:chave" (guardado na subcoleção sites/{id}/images)
 *
 * Tudo é opcional: o que não for editado usa o texto original do modelo.
 */

export interface ServiceContent {
  title: string;
  desc: string;
  meta?: string;
  icon?: string;
}

export interface OfferingContent {
  name: string;
  desc: string;
  price: string;
  period?: string;
  tag?: string;
  highlight?: boolean;
}

export interface StatContent {
  value: string;
  label: string;
}

export interface TestimonialContent {
  name: string;
  role: string;
  text: string;
}

export interface FaqContent {
  q: string;
  a: string;
}

export interface StepContent {
  title: string;
  desc: string;
}

export type SectionToggle =
  | "stats"
  | "services"
  | "offerings"
  | "why"
  | "steps"
  | "gallery"
  | "portfolio"
  | "testimonials"
  | "faq"
  | "cta";

export interface SiteContent {
  brandName?: string;
  slogan?: string;
  summary?: string;
  logo?: string;
  seoTitle?: string;
  seoDescription?: string;
  whatsappMessage?: string;

  hero?: {
    eyebrow?: string;
    title?: string;
    highlight?: string;
    subtitle?: string;
    cta?: string;
    secondaryCta?: string;
    badges?: string[];
    image?: string;
  };
  stats?: StatContent[];
  services?: { kicker?: string; title?: string; items?: ServiceContent[] };
  offerings?: { kicker?: string; title?: string; subtitle?: string; items?: OfferingContent[] };
  why?: { kicker?: string; title?: string; text?: string; points?: string[]; image?: string };
  steps?: { kicker?: string; title?: string; items?: StepContent[] };
  gallery?: string[];
  portfolio?: { kicker?: string; title?: string; text?: string; images?: string[] };
  testimonials?: { kicker?: string; title?: string; items?: TestimonialContent[] };
  faq?: { kicker?: string; title?: string; text?: string; items?: FaqContent[] };
  cta?: { title?: string; text?: string; button?: string };
  contact?: {
    city?: string;
    address?: string;
    hours?: string;
    whatsapp?: string;
    email?: string;
    instagram?: string;
    mapsUrl?: string;
  };
  footerText?: string;
  hide?: Partial<Record<SectionToggle, boolean>>;
}

/** Interface mínima de um modelo, suficiente para aplicar personalizações. */
export interface NicheLike {
  slug: string;
  summary: string;
  brand: { name: string; slogan: string };
  hero: {
    eyebrow: string;
    title: string;
    highlight: string;
    subtitle: string;
    cta: string;
    secondaryCta: string;
    badges: string[];
  };
  image: string;
  gallery: string[];
  portfolio?: string[];
  stats: { value: string; label: string }[];
  services: { icon: string; title: string; desc: string; meta?: string }[];
  why: { kicker: string; title: string; text: string; points: string[] };
  offerings?: {
    kicker: string;
    title: string;
    subtitle?: string;
    variant: "plans" | "menu" | "list" | "cards";
    items: { name: string; desc: string; price: string; period?: string; tag?: string; highlight?: boolean }[];
  };
  steps: { title: string; desc: string }[];
  testimonials: { name: string; role: string; text: string }[];
  faq: { q: string; a: string }[];
  contact: { city: string; address: string; hours: string };
  whatsappMessage: string;
}

const pick = (value: string | undefined | null, fallback: string) =>
  value !== undefined && value !== null && String(value).trim() ? String(value) : fallback;

const pickList = (list: string[] | undefined, fallback: string[]) => {
  const clean = (list ?? []).filter(v => typeof v === "string");
  return clean.length ? clean : fallback;
};

export type ImageResolver = (ref: string | undefined | null, fallback: string) => string;

const identityResolver: ImageResolver = (ref, fallback) => (ref && ref.trim() ? ref : fallback);

/** Ativos carregados (base64) de um site: { chave: "data:image/..." }. */
export function assetResolver(assets: Record<string, string> | null | undefined): ImageResolver {
  return (ref, fallback) => {
    if (!ref || !ref.trim()) return fallback;
    if (ref.startsWith("@img:")) return assets?.[ref.slice(5)] || fallback;
    return ref;
  };
}

/** Aplica as personalizações do dono sobre o modelo original. */
export function applySiteContent<N extends NicheLike>(
  niche: N,
  content: SiteContent | null | undefined,
  resolve: ImageResolver = identityResolver,
): N {
  const c: SiteContent = content ?? {};
  const brandName = pick(c.brandName, niche.brand.name);
  const out: any = {
    ...niche,
    summary: pick(c.summary, niche.summary),
    brand: {
      ...niche.brand,
      name: brandName,
      slogan: pick(c.slogan, niche.brand.slogan),
    },
    logo: c.logo ? resolve(c.logo, "") : "",
    hero: {
      ...niche.hero,
      eyebrow: pick(c.hero?.eyebrow, niche.hero.eyebrow),
      title: pick(c.hero?.title, niche.hero.title),
      highlight: pick(c.hero?.highlight, niche.hero.highlight),
      subtitle: pick(c.hero?.subtitle, niche.hero.subtitle),
      cta: pick(c.hero?.cta, niche.hero.cta),
      secondaryCta: pick(c.hero?.secondaryCta, niche.hero.secondaryCta),
      badges: pickList(c.hero?.badges, niche.hero.badges),
    },
    image: resolve(c.hero?.image, niche.image),
    gallery: (c.gallery?.length ? c.gallery : niche.gallery).map((g, i) => resolve(g, niche.gallery[i] ?? niche.image)),
    stats: c.stats?.length ? c.stats.filter(s => s && (s.value || s.label)) : niche.stats,
    services: c.services?.items?.length
      ? c.services.items
          .filter(s => s && (s.title || s.desc))
          .map((s, i) => ({
            icon: s.icon ?? niche.services[i]?.icon ?? "star",
            title: s.title,
            desc: s.desc,
            meta: s.meta,
          }))
      : niche.services,
    why: {
      ...niche.why,
      kicker: pick(c.why?.kicker, niche.why.kicker),
      title: pick(c.why?.title, niche.why.title),
      text: pick(c.why?.text, niche.why.text),
      points: pickList(c.why?.points, niche.why.points),
      image: resolve(c.why?.image, niche.gallery[0]),
    },
    steps: c.steps?.items?.length ? c.steps.items.filter(s => s && (s.title || s.desc)) : niche.steps,
    testimonials: c.testimonials?.items?.length
      ? c.testimonials.items.filter(t => t && (t.name || t.text))
      : niche.testimonials,
    faq: c.faq?.items?.length ? c.faq.items.filter(f => f && (f.q || f.a)) : niche.faq,
    contact: {
      ...niche.contact,
      city: pick(c.contact?.city, niche.contact.city),
      address: pick(c.contact?.address, niche.contact.address),
      hours: pick(c.contact?.hours, niche.contact.hours),
      email: c.contact?.email ?? "",
      instagram: c.contact?.instagram ?? "",
      mapsUrl: c.contact?.mapsUrl ?? "",
    },
    whatsappMessage: pick(c.whatsappMessage, niche.whatsappMessage),
    hide: { ...(c.hide ?? {}) },
    labels: {
      services: {
        kicker: pick(c.services?.kicker, "O que fazemos"),
        title: pick(c.services?.title, `Serviços pensados para ${brandName}`),
      },
      offerings: c.offerings
        ? {
            kicker: pick(c.offerings.kicker, niche.offerings?.kicker ?? "Valores"),
            title: pick(c.offerings.title, niche.offerings?.title ?? "Nossos valores"),
            subtitle: pick(c.offerings.subtitle, niche.offerings?.subtitle ?? ""),
          }
        : undefined,
      portfolio: {
        kicker: pick(c.portfolio?.kicker, "Portfólio"),
        title: pick(c.portfolio?.title, "O nosso trabalho em movimento"),
        text: pick(c.portfolio?.text, `Uma seleção de entregas e bastidores da ${brandName}.`),
      },
      testimonials: {
        kicker: pick(c.testimonials?.kicker, "Depoimentos"),
        title: pick(c.testimonials?.title, "Quem confia, indica"),
      },
      faq: {
        kicker: pick(c.faq?.kicker, "Dúvidas frequentes"),
        title: pick(c.faq?.title, "Ainda com alguma dúvida?"),
        text: pick(c.faq?.text, "Respondemos em poucos minutos pelo WhatsApp. Sem robôs, sem formulários longos."),
      },
      steps: {
        kicker: pick(c.steps?.kicker, "Como funciona"),
        title: pick(c.steps?.title, "Simples do primeiro contato à entrega"),
      },
      cta: {
        title: pick(c.cta?.title, `${brandName} está a uma mensagem de você`),
        text: pick(c.cta?.text, "Chame no WhatsApp e receba uma resposta personalizada em poucos minutos."),
        button: pick(c.cta?.button, `${pick(c.hero?.cta, niche.hero.cta)} no WhatsApp`),
      },
      footer: pick(c.footerText, "Site desenvolvido com estratégia."),
    },
  };

  if (niche.offerings) {
    out.offerings = {
      ...niche.offerings,
      kicker: pick(c.offerings?.kicker, niche.offerings.kicker),
      title: pick(c.offerings?.title, niche.offerings.title),
      subtitle: pick(c.offerings?.subtitle, niche.offerings.subtitle ?? ""),
      items: c.offerings?.items?.length
        ? c.offerings.items.filter(i => i && (i.name || i.price))
        : niche.offerings.items,
    };
  }
  if (c.portfolio?.images?.length) {
    out.portfolio = [...(niche.portfolio ?? []), ...c.portfolio.images.filter(Boolean)].slice(0, 12).map(p => resolve(p, p));
  }
  return out as N;
}

/** Remove referências a imagens enviadas (para miniaturas leves). */
export function stripUploadedImages(content: SiteContent | null | undefined): SiteContent | null | undefined {
  if (!content) return content;
  const fix = (v?: string) => (v && v.startsWith("@img:") ? undefined : v);
  return {
    ...content,
    logo: fix(content.logo),
    hero: content.hero ? { ...content.hero, image: fix(content.hero.image) } : undefined,
    why: content.why ? { ...content.why, image: fix(content.why.image) } : undefined,
    gallery: content.gallery?.map(g => fix(g) ?? ""),
    portfolio: content.portfolio
      ? { ...content.portfolio, images: content.portfolio.images?.map(i => fix(i) ?? "") }
      : undefined,
  };
}

/** Compatibilidade com o servidor legado (o site agora usa apenas o Firebase). */
import { z } from "zod";
export const siteContentSchema = z.record(z.string(), z.any());
