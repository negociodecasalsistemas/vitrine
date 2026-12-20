export const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number.isFinite(value) ? value : 0);

export const brlCompact = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: value % 1 ? 2 : 0 }).format(value || 0);

export const fmtDate = (d?: Date | null) =>
  d ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d) : "—";

export const fmtDateTime = (d?: Date | null) =>
  d
    ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d)
    : "—";

export const fmtDayMonth = (d?: Date | null) => (d ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long" }).format(d) : "—");

export function daysUntil(d?: Date | null) {
  if (!d) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

export const onlyDigits = (v: string) => (v ?? "").replace(/\D/g, "");

/** Formata número brasileiro: (11) 99999-9999 */
export function formatPhone(value: string) {
  const d = onlyDigits(value);
  const local = d.startsWith("55") && d.length > 11 ? d.slice(2) : d;
  if (local.length <= 2) return local;
  if (local.length <= 6) return `(${local.slice(0, 2)}) ${local.slice(2)}`;
  if (local.length <= 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`;
}

/** Normaliza para envio no WhatsApp: DDI 55 + DDD + número. */
export function waNumber(value: string) {
  let d = onlyDigits(value);
  if (!d) return "";
  if (d.length <= 11) d = `55${d}`;
  return d;
}

export function whatsappLink(number: string, message = "") {
  const n = waNumber(number);
  if (!n) return "#";
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function formatCpf(value: string) {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function isValidCpf(value: string) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let d1 = (sum * 10) % 11 % 10;
  if (d1 !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  const d2 = (sum * 10) % 11 % 10;
  return d2 === Number(cpf[10]);
}

export function formatCardNumber(value: string) {
  return onlyDigits(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function formatExpiry(value: string) {
  const d = onlyDigits(value).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}

/** Traduz os motivos de recusa do Mercado Pago para linguagem amigável. */
export const MP_DETAIL_LABEL: Record<string, string> = {
  cc_rejected_insufficient_amount: "Saldo/limite insuficiente no cartão",
  cc_rejected_bad_filled_card_number: "Número do cartão incorreto",
  cc_rejected_bad_filled_date: "Data de validade incorreta",
  cc_rejected_bad_filled_other: "Dados do cartão incorretos",
  cc_rejected_bad_filled_security_code: "Código de segurança incorreto",
  cc_rejected_blacklist: "Cartão bloqueado pelo banco",
  cc_rejected_call_for_authorize: "O banco precisa autorizar a compra (ligue para o banco)",
  cc_rejected_card_disabled: "Cartão desativado (ative com o banco)",
  cc_rejected_card_error: "Erro no cartão",
  cc_rejected_duplicated_payment: "Pagamento duplicado",
  cc_rejected_high_risk: "Recusado por segurança",
  cc_rejected_invalid_installments: "Parcelas inválidas",
  cc_rejected_max_attempts: "Muitas tentativas, use outro cartão",
  cc_rejected_other_reason: "O banco recusou o pagamento",
  cc_amount_rate_limit_exceeded: "Limite de tentativas excedido, tente mais tarde",
  rejected_by_bank: "Recusado pelo banco",
  insufficient_amount: "Saldo/limite insuficiente",
  local_payment_error: "Erro no pagamento",
  pending_challenge: "O banco pediu uma verificação extra",
  pending_contingency: "Pagamento em análise",
  processing_error: "Erro ao processar",
};

export const mpDetailLabel = (detail?: string) =>
  (detail && MP_DETAIL_LABEL[detail]) || (detail ? "Pagamento recusado" : "Erro no pagamento");
