import { z } from "zod";

/**
 * Personalizações que o dono do site (comprador) pode fazer no painel.
 * Tudo é opcional: o que não for editado usa o texto original do modelo.
 */
export interface ServiceContent {
  title: string;
  desc: string;
  meta?: string;
}

export interface SiteContent {
  brandName?: string;
  slogan?: string;
  heroTitle?: string;
  heroHighlight?: string;
  heroSubtitle?: string;
  heroCta?: string;
  whatsapp?: string;
  city?: string;
  address?: string;
  hours?: string;
  heroImage?: string;
  portfolio?: string[];
  services?: ServiceContent[];
}

const shortText = (max: number) => z.string().trim().max(max);

export const siteContentSchema = z.object({
  brandName: shortText(60).optional(),
  slogan: shortText(80).optional(),
  heroTitle: shortText(120).optional(),
  heroHighlight: shortText(80).optional(),
  heroSubtitle: shortText(400).optional(),
  heroCta: shortText(40).optional(),
  whatsapp: z
    .string()
    .trim()
    .regex(/^$|^\d{10,15}$/, "WhatsApp deve conter de 10 a 15 dígitos")
    .optional(),
  city: shortText(80).optional(),
  address: shortText(160).optional(),
  hours: shortText(160).optional(),
  heroImage: z.string().trim().max(600).optional(),
  portfolio: z.array(z.string().trim().max(600)).max(12).optional(),
  services: z
    .array(z.object({ title: shortText(80), desc: shortText(300), meta: shortText(40).optional() }))
    .max(12)
    .optional(),
});

/** Interface mínima de um modelo, suficiente para aplicar personalizações. */
export interface NicheLike {
  brand: { name: string; slogan: string };
  hero: { title: string; highlight: string; subtitle: string; cta: string };
  contact: { city: string; address: string; hours: string };
  image: string;
  gallery: string[];
  portfolio?: string[];
  services: { icon: string; title: string; desc: string; meta?: string }[];
}

const pick = (value: string | undefined, fallback: string) => (value && value.trim() ? value : fallback);

/** Aplica as personalizações do comprador sobre o modelo original. */
export function applySiteContent<N extends NicheLike>(niche: N, content: SiteContent | null | undefined): N {
  if (!content) return niche;
  const c = content;
  return {
    ...niche,
    brand: {
      name: pick(c.brandName, niche.brand.name),
      slogan: pick(c.slogan, niche.brand.slogan),
    },
    hero: {
      ...niche.hero,
      title: pick(c.heroTitle, niche.hero.title),
      highlight: pick(c.heroHighlight, niche.hero.highlight),
      subtitle: pick(c.heroSubtitle, niche.hero.subtitle),
      cta: pick(c.heroCta, niche.hero.cta),
    },
    contact: {
      city: pick(c.city, niche.contact.city),
      address: pick(c.address, niche.contact.address),
      hours: pick(c.hours, niche.contact.hours),
    },
    image: pick(c.heroImage, niche.image),
    portfolio: c.portfolio?.filter(Boolean).length ? c.portfolio.filter(Boolean) : niche.portfolio,
    services: c.services?.length
      ? c.services.map((s, i) => ({ icon: niche.services[i]?.icon ?? "star", title: s.title, desc: s.desc, meta: s.meta }))
      : niche.services,
  };
}
