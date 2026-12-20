import { firebaseAuth } from "./firebase";

export interface PromoQuote {
  code: string;
  reservationId: string;
  discountPercent: number;
  months: number;
  baseAmount: number;
  amount: number;
}

export interface PixCharge {
  paymentId: string;
  amount: number;
  qrCode: string;
  qrCodeBase64: string;
  expiresAt: string;
  reused?: boolean;
}

async function checkoutRequest<T>(payload: Record<string, unknown>): Promise<T> {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error("Entre na sua conta para continuar.");
  const token = await user.getIdToken();
  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text }; }
  if (!response.ok) throw new Error(String(data.message || `Não foi possível concluir a solicitação (${response.status}).`));
  return data as T;
}

export const reservePromo = (siteId: string, code: string) => checkoutRequest<PromoQuote>({ action: "reserve-promo", siteId, code });
export const releasePromo = (siteId: string, code: string, reservationId: string) => checkoutRequest<{ released: boolean }>({ action: "release-promo", siteId, code, reservationId });
export const createPixCharge = (siteId: string, email: string, attemptId: string, promoCode?: string, reservationId?: string) => checkoutRequest<PixCharge>({ action: "create-pix", siteId, email, attemptId, promoCode, reservationId });
export const resumePixCharge = (siteId: string) => checkoutRequest<{ charge: PixCharge | null }>({ action: "resume-pix", siteId });
export const getPixStatus = (siteId: string, paymentId: string) => checkoutRequest<{ status: string; statusDetail: string; expiresAt: string | null }>({ action: "pix-status", siteId, paymentId });
export const cancelPixCharge = (siteId: string, paymentId: string) => checkoutRequest<{ canceled: boolean }>({ action: "cancel-pix", siteId, paymentId });
export const confirmCardSubscription = (params: { siteId: string; preapprovalId: string; email: string; promoCode?: string; reservationId?: string }) => checkoutRequest<{ status: string; preapprovalId: string; amount: number; nextPaymentDate: string }>({ action: "confirm-card", ...params });
