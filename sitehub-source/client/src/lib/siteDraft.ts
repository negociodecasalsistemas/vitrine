/**
 * Monta o rascunho editável de um site: parte do que o dono já salvou
 * e completa com os textos do modelo (assim o editor mostra o conteúdo real).
 * Ao salvar, `cleanContent` remove campos vazios para manter o documento leve.
 */
import type { Niche } from "@/data/types";
import type { SiteContent, SectionToggle } from "@shared/siteContent";

const s = (v?: string) => v ?? "";

export function draftFromNiche(niche: Niche, content?: SiteContent | null): SiteContent {
  const c = content ?? {};
  return {
    brandName: s(c.brandName ?? niche.brand.name),
    slogan: s(c.slogan ?? niche.brand.slogan),
    summary: s(c.summary ?? niche.summary),
    logo: c.logo,
    seoTitle: s(c.seoTitle),
    seoDescription: s(c.seoDescription),
    whatsappMessage: s(c.whatsappMessage ?? niche.whatsappMessage),
    hero: {
      eyebrow: s(c.hero?.eyebrow ?? niche.hero.eyebrow),
      title: s(c.hero?.title ?? niche.hero.title),
      highlight: s(c.hero?.highlight ?? niche.hero.highlight),
      subtitle: s(c.hero?.subtitle ?? niche.hero.subtitle),
      cta: s(c.hero?.cta ?? niche.hero.cta),
      secondaryCta: s(c.hero?.secondaryCta ?? niche.hero.secondaryCta),
      badges: [...(c.hero?.badges ?? niche.hero.badges)],
      image: c.hero?.image,
    },
    stats: (c.stats?.length ? c.stats : niche.stats).map(x => ({ value: s(x.value), label: s(x.label) })),
    services: {
      kicker: s(c.services?.kicker ?? "O que fazemos"),
      title: s(c.services?.title),
      items: (c.services?.items?.length ? c.services.items : niche.services).map(x => ({ title: s(x.title), desc: s(x.desc), meta: s(x.meta), icon: x.icon })),
    },
    offerings: niche.offerings
      ? {
          kicker: s(c.offerings?.kicker ?? niche.offerings.kicker),
          title: s(c.offerings?.title ?? niche.offerings.title),
          subtitle: s(c.offerings?.subtitle ?? niche.offerings.subtitle),
          items: (c.offerings?.items?.length ? c.offerings.items : niche.offerings.items).map(x => ({
            name: s(x.name),
            desc: s(x.desc),
            price: s(x.price),
            period: s(x.period),
            tag: s(x.tag),
            highlight: !!x.highlight,
          })),
        }
      : undefined,
    why: {
      kicker: s(c.why?.kicker ?? niche.why.kicker),
      title: s(c.why?.title ?? niche.why.title),
      text: s(c.why?.text ?? niche.why.text),
      points: [...(c.why?.points ?? niche.why.points)],
      image: c.why?.image,
    },
    steps: {
      kicker: s(c.steps?.kicker ?? "Como funciona"),
      title: s(c.steps?.title ?? "Simples do primeiro contato à entrega"),
      items: (c.steps?.items?.length ? c.steps.items : niche.steps).map(x => ({ title: s(x.title), desc: s(x.desc) })),
    },
    gallery: [...(c.gallery?.length ? c.gallery : niche.gallery)],
    portfolio: {
      kicker: s(c.portfolio?.kicker ?? "Portfólio"),
      title: s(c.portfolio?.title ?? "O nosso trabalho em movimento"),
      text: s(c.portfolio?.text),
      images: [...(c.portfolio?.images ?? [])],
    },
    testimonials: {
      kicker: s(c.testimonials?.kicker ?? "Depoimentos"),
      title: s(c.testimonials?.title ?? "Quem confia, indica"),
      items: (c.testimonials?.items?.length ? c.testimonials.items : niche.testimonials).map(x => ({ name: s(x.name), role: s(x.role), text: s(x.text) })),
    },
    faq: {
      kicker: s(c.faq?.kicker ?? "Dúvidas frequentes"),
      title: s(c.faq?.title ?? "Ainda com alguma dúvida?"),
      text: s(c.faq?.text ?? "Respondemos em poucos minutos pelo WhatsApp. Sem robôs, sem formulários longos."),
      items: (c.faq?.items?.length ? c.faq.items : niche.faq).map(x => ({ q: s(x.q), a: s(x.a) })),
    },
    cta: {
      title: s(c.cta?.title),
      text: s(c.cta?.text),
      button: s(c.cta?.button),
    },
    contact: {
      city: s(c.contact?.city ?? niche.contact.city),
      address: s(c.contact?.address ?? niche.contact.address),
      hours: s(c.contact?.hours ?? niche.contact.hours),
      email: s(c.contact?.email),
      instagram: s(c.contact?.instagram),
      mapsUrl: s(c.contact?.mapsUrl),
    },
    footerText: s(c.footerText ?? "Site desenvolvido com estratégia."),
    hide: { ...(c.hide ?? {}) },
  };
}

function prune<T extends Record<string, any>>(obj: T): T {
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string") {
      const t = v.trim();
      if (t) out[k] = t;
      continue;
    }
    if (Array.isArray(v)) {
      const arr = v
        .map(x => (typeof x === "string" ? x.trim() : x && typeof x === "object" ? prune(x) : x))
        .filter(x => (typeof x === "string" ? x !== "" : x && (typeof x !== "object" || Object.keys(x).length > 0)));
      if (arr.length) out[k] = arr;
      continue;
    }
    if (typeof v === "object") {
      const p = prune(v);
      if (Object.keys(p).length) out[k] = p;
      continue;
    }
    out[k] = v;
  }
  return out as T;
}

export function cleanContent(d: SiteContent): SiteContent {
  const cleaned = prune(d);
  const hide = Object.fromEntries(Object.entries(d.hide ?? {}).filter(([, v]) => v)) as Partial<Record<SectionToggle, boolean>>;
  if (Object.keys(hide).length) cleaned.hide = hide;
  return cleaned;
}

/** Chaves "@img:" referenciadas no conteúdo. */
export function referencedAssets(content: SiteContent): Set<string> {
  const found = new Set<string>();
  const add = (v?: string) => {
    if (v && v.startsWith("@img:")) found.add(v.slice(5));
  };
  add(content.logo);
  add(content.hero?.image);
  add(content.why?.image);
  content.gallery?.forEach(add);
  content.portfolio?.images?.forEach(add);
  return found;
}
