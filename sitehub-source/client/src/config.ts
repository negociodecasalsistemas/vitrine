/**
 * CONFIGURAÇÃO DO DONO
 * ------------------------------------------------------------------
 * Edite os valores abaixo ou use a página oculta "/config" no site
 * (salva no navegador e sobrescreve estes valores) para testar.
 */
export interface SiteSettings {
  /** Nome da sua marca exibido na vitrine. */
  brandName: string;
  /** Seu WhatsApp com DDI e DDD, só números. Ex.: 5511999999999 */
  whatsappNumber: string;
  /** Link de pagamento (checkout) usado no botão "Ir para o pagamento". */
  paymentLink: string;
  /** Modelo do link exclusivo do cliente após a compra. Use {slug} e {cor}. Ex.: https://cliente.seudominio.com/{slug} */
  deliveryLinkTemplate: string;
  /** Preço de cada modelo exibido na compra. Ex.: "R$ 1.497" */
  price: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Vitrion Sites",
  whatsappNumber: "5511999999999",
  paymentLink: "",
  deliveryLinkTemplate: "",
  price: "R$ 1.497",
};

const KEY = "vitrine:settings";

export function getSettings(): SiteSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SiteSettings>) };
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
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function fillTemplate(template: string, slug: string, cor: string) {
  return template.replaceAll("{slug}", slug).replaceAll("{cor}", cor);
}
