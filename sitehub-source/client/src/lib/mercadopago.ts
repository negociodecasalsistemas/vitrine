/**
 * Integração com o Mercado Pago.
 *
 * - Checkout no próprio site: usa a Public Key + MercadoPago.js para tokenizar o cartão
 *   e criar a assinatura (preapproval "authorized") — cobrança automática todo mês.
 * - Sincronização: o painel do administrador usa o Access Token para consultar
 *   assinaturas e pagamentos (aprovados/recusados) e cancelar assinaturas.
 */
import { addPaymentEvent, paymentExists, Timestamp, type PaymentEvent, type Site } from "./db";
import { firebaseAuth } from "./firebase";

const SDK_URL = "https://sdk.mercadopago.com/js/v2";
const API = "https://api.mercadopago.com";

let sdkPromise: Promise<void> | null = null;
function loadSdkScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("Indisponível"));
  if ((window as any).MercadoPago) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SDK_URL;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        sdkPromise = null;
        reject(new Error("Não foi possível carregar o Mercado Pago. Verifique sua conexão."));
      };
      document.head.appendChild(s);
    });
  }
  return sdkPromise;
}

export async function getMpInstance(publicKey: string) {
  await loadSdkScript();
  const Ctor = (window as any).MercadoPago;
  if (!Ctor) throw new Error("Mercado Pago indisponível.");
  return new Ctor(publicKey, { locale: "pt-BR" });
}

export interface CardForm {
  cardNumber: string;
  cardholderName: string;
  cardExpirationMonth: string;
  cardExpirationYear: string;
  securityCode: string;
  identificationType: string;
  identificationNumber: string;
  email: string;
}

export async function createCardToken(publicKey: string, card: CardForm) {
  const mp = await getMpInstance(publicKey);
  try {
    const token = await mp.createCardToken({
      cardNumber: card.cardNumber.replace(/\s+/g, ""),
      cardholderName: card.cardholderName.trim(),
      cardExpirationMonth: card.cardExpirationMonth,
      cardExpirationYear: card.cardExpirationYear,
      securityCode: card.securityCode,
      identificationType: card.identificationType || "CPF",
      identificationNumber: card.identificationNumber.replace(/\D/g, ""),
    });
    return token as { id: string; last_four_digits?: string; payment_method?: { id?: string; type?: string } };
  } catch (err: any) {
    const messages = (err?.cause ?? []).map((c: any) => c?.message).filter(Boolean);
    throw new Error(messages[0] || "Dados do cartão inválidos. Confira e tente novamente.");
  }
}

export interface PreapprovalResult {
  id: string;
  status: string;
  status_detail?: string;
  external_reference?: string;
  message?: string;
}

export async function createPreapproval(
  publicKey: string,
  params: { amount: number; reason: string; payerEmail: string; cardTokenId: string; externalReference: string; backUrl: string },
): Promise<PreapprovalResult> {
  const mp = await getMpInstance(publicKey);
  const body = {
    reason: params.reason,
    external_reference: params.externalReference,
    back_url: params.backUrl,
    payer_email: params.payerEmail,
    card_token_id: params.cardTokenId,
    status: "authorized",
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: Number(params.amount.toFixed(2)),
      currency_id: "BRL",
    },
  };
  try {
    return await mp.preapproval.create({ body });
  } catch (err: any) {
    const mpMessage = err?.message ? String(err.message) : "";
    let detail = mpMessage;
    try {
      const parsed = JSON.parse(mpMessage);
      detail = parsed.message || parsed.error || mpMessage;
    } catch {}
    throw new Error(detail || "O Mercado Pago recusou a assinatura. Tente outro cartão.");
  }
}

/* ------------------------------------------------------------------ */
/* API com Access Token (somente no painel do administrador)           */
/* ------------------------------------------------------------------ */

export async function mpFetch<T = any>(accessToken: string, path: string, init?: RequestInit): Promise<T> {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error("Sua sessão expirou. Entre novamente como administrador.");
  const firebaseIdToken = await user.getIdToken();
  const res = await fetch("/api/mercadopago", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${firebaseIdToken}` },
    body: JSON.stringify({
      accessToken,
      path,
      method: init?.method ?? "GET",
      body: init?.body ?? null,
    }),
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = data?.message || data?.error || `Erro ${res.status}`;
    const error: any = new Error(msg);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data as T;
}

export async function testConnection(accessToken: string) {
  const me = await mpFetch(accessToken, "/users/me");
  return { id: me.id, nickname: me.nickname || me.email || "", email: me.email || "" };
}

export async function cancelPreapproval(accessToken: string, id: string) {
  return mpFetch(accessToken, `/preapproval/${id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
}

export async function getPreapproval(accessToken: string, id: string) {
  return mpFetch(accessToken, `/preapproval/${id}`);
}

/* ------------------------------------------------------------------ */
/* Sincronização                                                       */
/* ------------------------------------------------------------------ */

interface MpPayment {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  date_created?: string;
  date_approved?: string;
  payment_method_id?: string;
  payment_type_id?: string;
  card?: { last_four_digits?: string; first_six_digits?: string; expiration_month?: number; expiration_year?: number };
  payer?: { email?: string; identification?: { number?: string } };
  external_reference?: string;
}

async function collectPaymentIds(token: string, preapprovalId: string, siteId: string): Promise<Set<string>> {
  const ids = new Set<string>();
  const grab = (obj: any) => {
    if (!obj) return;
    if (Array.isArray(obj)) return obj.forEach(grab);
    if (obj.results) return grab(obj.results);
    if (obj.payment_id) ids.add(String(obj.payment_id));
    if (obj.id && (obj.preapproval_id || obj.transaction_amount !== undefined)) ids.add(String(obj.id));
    if (obj.id && obj.status && obj.payment_method_id) ids.add(String(obj.id));
  };
  await Promise.all([
    mpFetch(token, `/authorized_payments/${preapprovalId}`).then(grab).catch(() => null),
    mpFetch(token, `/authorized_payments/${preapprovalId}/payments`).then(grab).catch(() => null),
    mpFetch(token, `/v1/payments/search?external_reference=${encodeURIComponent(siteId)}&sort=date_created&criteria=desc`).then(grab).catch(() => null),
  ]);
  return ids;
}

const mpStatusToPayment = (status: string): PaymentEvent["status"] =>
  status === "approved"
    ? "approved"
    : status === "refunded" || status === "charged_back"
      ? "refunded"
      : status === "cancelled"
        ? "canceled"
        : status === "in_process" || status === "in_mediation" || status === "authorized"
          ? "pending"
          : "rejected";

export interface SiteSync {
  updates: Record<string, unknown>;
  newEvents: Omit<PaymentEvent, "id" | "createdAt">[];
  preapprovalStatus?: string;
}

/** Consulta o Mercado Pago e devolve o que precisa ser atualizado no site. */
export async function syncSite(token: string, site: Site): Promise<SiteSync> {
  const preapprovalId = site.subscription?.mpPreapprovalId;
  if (!preapprovalId) return { updates: {}, newEvents: [] };
  const updates: Record<string, unknown> = {};
  const newEvents: SiteSync["newEvents"] = [];

  const pre = await getPreapproval(token, preapprovalId).catch(err => {
    if (err?.status === 404) return null;
    throw err;
  });

  if (pre) {
    const status: string = pre.status ?? "";
    updates["subscription.status"] = status;
    const next = pre.next_payment_date ? new Date(pre.next_payment_date) : null;
    if (next) updates["subscription.nextPaymentDate"] = Timestamp.fromDate(next);
    if (pre.auto_recurring?.transaction_amount) updates["subscription.amount"] = Number(pre.auto_recurring.transaction_amount);
    if (status === "cancelled" && site.status !== "canceled") {
      updates.status = "canceled";
      updates["subscription.autoRenew"] = false;
    } else if (status === "authorized" && (site.status === "pending" || site.status === "canceled")) {
      updates.status = "active";
      updates["subscription.autoRenew"] = true;
    }
  }

  const ids = await collectPaymentIds(token, preapprovalId, site.id);
  let latestApproved: Date | null = null;
  let latestStatus: string | null = null;
  const checked = Array.from(ids).slice(0, 12);
  for (const pid of checked) {
    if (await paymentExists(pid)) continue;
    const p = await mpFetch<MpPayment>(token, `/v1/payments/${pid}`).catch(() => null);
    if (!p) continue;
    const date = new Date(p.date_approved || p.date_created || Date.now());
    const status = mpStatusToPayment(p.status);
    if (status === "approved" && (!latestApproved || date > latestApproved)) latestApproved = date;
    newEvents.push({
      siteId: site.id,
      ownerUid: site.ownerUid,
      ownerEmail: site.ownerEmail,
      clientName: site.ownerName,
      clientWhatsapp: site.whatsapp,
      siteName: site.businessName || site.content?.brandName || site.nicheSlug,
      nicheSlug: site.nicheSlug,
      amount: Number(p.transaction_amount ?? site.subscription?.amount ?? 0),
      status,
      statusDetail: p.status_detail ?? "",
      method: p.payment_type_id || "credit_card",
      cardBrand: p.payment_method_id ?? "",
      cardLast4: p.card?.last_four_digits ?? "",
      mpPaymentId: pid,
      mpPreapprovalId: preapprovalId,
      source: "mercadopago",
      date,
      resolved: status === "approved",
    });
    latestStatus = status;
  }

  if (latestApproved && (!site.subscription?.lastPaymentAt || latestApproved > site.subscription.lastPaymentAt)) {
    updates["subscription.lastPaymentAt"] = Timestamp.fromDate(latestApproved);
    updates["subscription.lastPaymentStatus"] = "approved";
  } else if (latestStatus && latestStatus !== "approved") {
    updates["subscription.lastPaymentStatus"] = latestStatus;
    updates["subscription.lastPaymentAt"] = Timestamp.fromDate(new Date());
  }

  return { updates, newEvents, preapprovalStatus: pre?.["status"] };
}

export async function syncAllSites(token: string, sites: Site[], onProgress?: (done: number, total: number) => void) {
  const targets = sites.filter(s => s.subscription?.mpPreapprovalId && s.status !== "canceled");
  const result = { updated: 0, events: 0, errors: 0 };
  let done = 0;
  for (const site of targets) {
    try {
      const r = await syncSite(token, site);
      if (Object.keys(r.updates).length) {
        const { adminUpdateSite } = await import("./db");
        await adminUpdateSite(site.id, r.updates);
        result.updated++;
      }
      for (const ev of r.newEvents) {
        await addPaymentEvent(ev).catch(() => undefined);
        result.events++;
      }
    } catch {
      result.errors++;
    }
    done++;
    onProgress?.(done, targets.length);
  }
  return result;
}
