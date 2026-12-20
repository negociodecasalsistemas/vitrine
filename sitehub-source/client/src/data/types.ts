export type CategoryId =
  | "saude"
  | "beleza"
  | "moda"
  | "imoveis"
  | "casa"
  | "tecnicos"
  | "gastronomia"
  | "juridico"
  | "educacao";

export type PaletteId =
  | "vermelho"
  | "azul"
  | "amarelo"
  | "laranja"
  | "roxo"
  | "preto"
  | "branco"
  | "off-white"
  | "marrom";

export type IconName =
  | "tooth"
  | "sparkles"
  | "heart"
  | "paw"
  | "scale"
  | "dumbbell"
  | "utensils"
  | "house"
  | "car"
  | "wrench"
  | "zap"
  | "droplet"
  | "wind"
  | "camera"
  | "hammer"
  | "saw"
  | "hardhat"
  | "window"
  | "bug"
  | "leaf"
  | "ruler"
  | "pen"
  | "calculator"
  | "calendar"
  | "laptop"
  | "smartphone"
  | "users"
  | "book"
  | "globe"
  | "party"
  | "star"
  | "shield"
  | "clock"
  | "map"
  | "gift"
  | "coffee"
  | "flame"
  | "award"
  | "headphones"
  | "trending"
  | "search"
  | "truck"
  | "smile"
  | "moon"
  | "sun"
  | "graduation"
  | "key"
  | "activity"
  | "bath"
  | "lightbulb"
  | "filetext"
  | "handshake";

/** Variante visual da demonstração: cada uma reorganiza o hero e a composição. */
export type DemoLayout = "editorial" | "split" | "centered" | "immersive";

export interface Service {
  icon: IconName;
  title: string;
  desc: string;
  meta?: string;
}

export interface Offering {
  name: string;
  desc: string;
  price: string;
  period?: string;
  tag?: string;
  highlight?: boolean;
}

export interface Testimonial {
  name: string;
  role: string;
  text: string;
}

export interface Niche {
  slug: string;
  name: string;
  shortName: string;
  category: CategoryId;
  keywords: string[];
  summary: string;
  defaultColor: PaletteId;
  layout: DemoLayout;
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
  /** Imagens opcionais da seção Portfólio (padrão: imagem principal + galeria). */
  portfolio?: string[];
  gallery: string[];
  stats: { value: string; label: string }[];
  services: Service[];
  why: { kicker: string; title: string; text: string; points: string[] };
  offerings?: {
    kicker: string;
    title: string;
    subtitle?: string;
    variant: "plans" | "menu" | "list" | "cards";
    items: Offering[];
  };
  steps: { title: string; desc: string }[];
  testimonials: Testimonial[];
  faq: { q: string; a: string }[];
  contact: { city: string; address: string; hours: string };
  whatsappMessage: string;
  accentWord?: string;
}

export const unsplash = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/** Aceita id do Unsplash ou uma URL completa de imagem. */
export const imageUrl = (src: string, w = 1600) =>
  /^(https?:|data:|blob:)/.test(src ?? "") ? src : unsplash(src, w);
