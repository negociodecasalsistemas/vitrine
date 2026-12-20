/**
 * CONFIGURAÇÃO PADRÃO DO DONO
 * ------------------------------------------------------------------
 * Os valores reais agora ficam no Firebase (public/config) e podem ser
 * editados no painel exclusivo (/admin). Aqui ficam apenas os padrões
 * usados antes de carregar a configuração e no fallback.
 */
import { whatsappLink as waLink } from "./lib/format";

export interface SiteSettings {
  brandName: string;
  whatsappNumber: string;
  /** Preço exibido (texto livre). */
  price: string;
  /** Valor numérico cobrado por mês, em reais. */
  monthlyPrice: number;
  paymentLink: string;
  deliveryLinkTemplate: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Vitrion Sites",
  whatsappNumber: "5511999999999",
  price: "R$ 99",
  monthlyPrice: 99,
  paymentLink: "",
  deliveryLinkTemplate: "",
};

const KEY = "vitrine:settings";

export function getSettings(): SiteSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    // Não aceita mais o preço antigo salvo localmente (R$ 1.497).
    if (parsed.price && !/99/.test(parsed.price)) delete parsed.price;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: SiteSettings) {
  window.localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("vitrine:settings-changed"));
}

export function resetSettings() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("vitrine:settings-changed"));
}

export function whatsappLink(message: string, number = getSettings().whatsappNumber) {
  return waLink(number, message);
}

export function fillTemplate(template: string, slug: string, cor: string) {
  return template.replaceAll("{slug}", slug).replaceAll("{cor}", cor);
}
