import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore, type DocumentData } from "firebase-admin/firestore";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const PROJECT_ID = "meusitevitrine";
const MP_API = "https://api.mercadopago.com";

type RequestLike = { headers?: Record<string, string | string[] | undefined>; query?: Record<string, unknown>; body?: unknown; method?: string };

export function getAdminDb() {
  let app = getApps()[0];
  if (!app) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error("Configure FIREBASE_SERVICE_ACCOUNT_JSON nas variáveis de ambiente da Vercel.");
    const serviceAccount = JSON.parse(raw);
    if (serviceAccount.private_key) serviceAccount.private_key = String(serviceAccount.private_key).replace(/\\n/g, "\n");
    app = initializeApp({ credential: cert(serviceAccount), projectId: serviceAccount.project_id || PROJECT_ID });
  }
  return getFirestore(app);
}

function header(req: RequestLike, name: string) {
  const entry = Object.entries(req.headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
  return Array.isArray(entry) ? entry[0] : entry ?? "";
}

export async function requireUser(req: RequestLike): Promise<DecodedIdToken> {
  const bearer = header(req, "authorization").replace(/^Bearer\s+/i, "").trim();
  if (!bearer) throw Object.assign(new Error("Entre na sua conta para continuar."), { status: 401 });
  getAdminDb();
  try {
    return await getAuth().verifyIdToken(bearer);
  } catch {
    throw Object.assign(new Error("Sua sessão expirou. Entre novamente."), { status: 401 });
  }
}

export async function requireOwnedSite(uid: string, email: string | undefined, emailVerified: boolean, siteId: string) {
  if (!/^[A-Za-z0-9_-]{5,80}$/.test(siteId)) throw Object.assign(new Error("Pedido inválido."), { status: 400 });
  const db = getAdminDb();
  const ref = db.collection("sites").doc(siteId);
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error("Site não encontrado."), { status: 404 });
  const site = snap.data()!;
  const ownsByUid = site.ownerUid === uid;
  const ownsByVerifiedEmail = emailVerified && !!email && String(site.ownerEmail ?? "").toLowerCase() === email.toLowerCase();
  if (!ownsByUid && !ownsByVerifiedEmail) {
    throw Object.assign(new Error("Esse pedido não pertence à sua conta."), { status: 403 });
  }
  return { ref, site, id: siteId };
}

export async function getMpCredentials() {
  const snap = await getAdminDb().doc("private/mercadopago").get();
  const accessToken = String(snap.data()?.accessToken ?? "").trim();
  if (!accessToken) throw Object.assign(new Error("O Mercado Pago ainda não está configurado no painel Vitrion."), { status: 503 });
  return { accessToken, webhookSecret: String(snap.data()?.webhookSecret ?? "").trim() };
}

export async function mpRequest<T = any>(accessToken: string, path: string, method = "GET", body?: unknown, idempotencyKey?: string): Promise<T> {
  const response = await fetch(new URL(path, MP_API), {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text }; }
  if (!response.ok) {
    const detail = data?.message || data?.cause?.[0]?.description || data?.error || `Mercado Pago respondeu ${response.status}.`;
    throw Object.assign(new Error(String(detail)), { status: response.status, upstream: data });
  }
  return data as T;
}

export function response(res: any, status: number, body: unknown) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  return res.status(status).json(body);
}

export function parseBody(body: unknown): Record<string, any> {
  if (typeof body === "string") {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return body && typeof body === "object" ? body as Record<string, any> : {};
}

export function randomId(bytes = 18) { return randomBytes(bytes).toString("hex"); }

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export function sitePrice(config: DocumentData | undefined) {
  const price = Number(config?.price ?? 99);
  return Number.isFinite(price) && price > 0 && price <= 1000 ? price : 99;
}

export async function reservePromo(codeInput: string, uid: string, siteId: string) {
  const code = String(codeInput ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (code.length < 6 || code.length > 32) throw Object.assign(new Error("Token inválido ou não encontrado."), { status: 404 });
  const db = getAdminDb();
  const ref = db.collection("promoCodes").doc(code);
  const reservationId = randomId(16);
  const now = Timestamp.now();
  const reservedUntil = Timestamp.fromDate(new Date(Date.now() + 30 * 60 * 1000));
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw Object.assign(new Error("Token inválido, já usado ou indisponível."), { status: 409 });
    const data = snap.data()!;
    const status = String(data.status ?? "available");
    const previousReservationActive = data.reservedUntil instanceof Timestamp && data.reservedUntil.toMillis() > Date.now();
    if (status === "used" || status === "canceled") throw Object.assign(new Error("Esse token já foi usado ou anulado."), { status: 409 });
    if (status === "reserved" && previousReservationActive && (data.reservedByUid !== uid || data.reservedSiteId !== siteId)) {
      throw Object.assign(new Error("Esse token está sendo usado em outro pagamento. Tente novamente mais tarde."), { status: 409 });
    }
    const discountPercent = Math.max(1, Math.min(99, Number(data.discountPercent) || 50));
    const months = Math.max(1, Math.min(120, Number(data.months) || 1));
    if (status === "reserved" && previousReservationActive) {
      return { code, reservationId: String(data.reservationId ?? ""), discountPercent, months };
    }
    tx.set(ref, {
      status: "reserved",
      reservedByUid: uid,
      reservedSiteId: siteId,
      reservationId,
      reservedAt: now,
      reservedUntil,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return { code, reservationId, discountPercent, months };
  });
}

export async function releasePromo(codeInput: string, uid: string, siteId: string, reservationId?: string) {
  if (!codeInput) return;
  const ref = getAdminDb().collection("promoCodes").doc(String(codeInput).trim().toUpperCase());
  await getAdminDb().runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const d = snap.data()!;
    if (d.status === "reserved" && d.reservedByUid === uid && d.reservedSiteId === siteId && (!reservationId || d.reservationId === reservationId)) {
      tx.update(ref, { status: "available", reservedByUid: FieldValue.delete(), reservedSiteId: FieldValue.delete(), reservationId: FieldValue.delete(), reservedAt: FieldValue.delete(), reservedUntil: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
    }
  });
}

export async function getReservation(code: string, uid: string, siteId: string, reservationId: string) {
  const ref = getAdminDb().collection("promoCodes").doc(String(code).trim().toUpperCase());
  const snap = await ref.get();
  if (!snap.exists) throw Object.assign(new Error("Token não encontrado."), { status: 409 });
  const d = snap.data()!;
  const isLive = d.status === "reserved" && d.reservedByUid === uid && d.reservedSiteId === siteId && d.reservationId === reservationId && d.reservedUntil instanceof Timestamp && d.reservedUntil.toMillis() > Date.now();
  if (!isLive) throw Object.assign(new Error("A reserva do token expirou. Aplique o token novamente."), { status: 409 });
  return { ref, code: String(code).trim().toUpperCase(), discountPercent: Number(d.discountPercent) || 50, months: Number(d.months) || 1 };
}

export function getRequestOrigin(req: RequestLike) {
  const host = header(req, "x-forwarded-host") || header(req, "host");
  const proto = header(req, "x-forwarded-proto") || "https";
  const fromEnv = process.env.PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  return fromEnv || (host ? `${proto}://${host}` : "https://vitrionsites.vercel.app");
}

function safeEqualHex(a: string, b: string) {
  if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

export function verifyMpWebhookSignature(signature: string, requestId: string, dataId: string, secret: string) {
  if (!signature || !requestId || !dataId || !secret) return false;
  const parts = Object.fromEntries(signature.split(",").map(part => {
    const [key, ...value] = part.split("=");
    return [key?.trim(), value.join("=").trim()];
  }));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const digest = createHmac("sha256", secret).update(manifest).digest("hex");
  return safeEqualHex(digest, parts.v1);
}

function paymentStatus(status: string) {
  if (status === "approved") return "approved";
  if (status === "refunded" || status === "charged_back") return "refunded";
  if (status === "cancelled" || status === "canceled" || status === "expired") return "canceled";
  if (status === "pending" || status === "in_process" || status === "authorized" || status === "action_required") return "pending";
  return "rejected";
}

function paymentEvent(siteId: string, site: DocumentData, payment: any) {
  const date = payment.date_approved || payment.date_created || new Date().toISOString();
  return {
    siteId,
    ownerUid: site.ownerUid ?? "",
    ownerEmail: site.ownerEmail ?? "",
    clientName: site.ownerName ?? "",
    clientWhatsapp: site.whatsapp ?? "",
    siteName: site.businessName || site.content?.brandName || site.nicheSlug || "Vitrion Sites",
    nicheSlug: site.nicheSlug ?? "",
    amount: Number(payment.transaction_amount ?? 0),
    status: paymentStatus(String(payment.status ?? "pending")),
    statusDetail: String(payment.status_detail ?? ""),
    method: String(payment.payment_method_id ?? payment.payment_type_id ?? ""),
    mpPaymentId: String(payment.id ?? ""),
    mpPreapprovalId: String(payment.preapproval_id ?? ""),
    source: "mercadopago",
    date: Timestamp.fromDate(new Date(date)),
    createdAt: FieldValue.serverTimestamp(),
    resolved: payment.status === "approved",
  };
}

async function markPromoUsedInTransaction(tx: FirebaseFirestore.Transaction, promoRef: FirebaseFirestore.DocumentReference, site: DocumentData, siteId: string, code: string, paymentId: string) {
  const snap = await tx.get(promoRef);
  if (!snap.exists) throw new Error("O token promocional não existe mais.");
  const d = snap.data()!;
  if (d.status === "used" && d.usedPaymentId === paymentId) return d;
  if (d.status !== "reserved" || d.reservedSiteId !== siteId) throw new Error("O token não está reservado para este pedido.");
  tx.update(promoRef, {
    status: "used",
    usedByUid: d.reservedByUid,
    usedByEmail: site.ownerEmail ?? "",
    usedByPhone: site.whatsapp ?? "",
    usedSiteId: siteId,
    usedSiteName: site.businessName || site.content?.brandName || "",
    usedAt: FieldValue.serverTimestamp(),
    usedPaymentId: paymentId,
    reservedByUid: FieldValue.delete(),
    reservedSiteId: FieldValue.delete(),
    reservationId: FieldValue.delete(),
    reservedAt: FieldValue.delete(),
    reservedUntil: FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return d;
}

export async function applyApprovedPix(payment: any) {
  const db = getAdminDb();
  const siteId = String(payment.metadata?.vitrion_site_id || payment.external_reference || "");
  if (!siteId) return false;
  const siteRef = db.collection("sites").doc(siteId);
  const billingRef = db.collection("privateBilling").doc(siteId);
  const paymentRef = db.collection("payments").doc(String(payment.id));
  await db.runTransaction(async tx => {
    const [siteSnap, paymentSnap, billingSnap] = await Promise.all([tx.get(siteRef), tx.get(paymentRef), tx.get(billingRef)]);
    if (!siteSnap.exists) throw new Error("Site não encontrado para este pagamento Pix.");
    const site = siteSnap.data()!;
    const billing = billingSnap.data() ?? {};
    const pending = billing.pendingPix ?? site.subscription?.pendingPix;
    if (!pending || String(pending.paymentId) !== String(payment.id)) {
      if (paymentSnap.exists && paymentSnap.data()?.status === "approved") return;
      throw new Error("Pagamento Pix não corresponde a uma cobrança pendente deste site.");
    }
    const paidAmount = Number(payment.transaction_amount ?? 0);
    const expectedAmount = Number(pending.amount ?? 0);
    if (payment.status !== "approved" || Math.abs(paidAmount - expectedAmount) > 0.01) throw new Error("Status ou valor do Pix não confere com o pedido.");
    const promoCode = String(pending.promoCode ?? "");
    let promoData: any = null;
    let promoRef: FirebaseFirestore.DocumentReference | null = null;
    if (promoCode && pending.reservationId) {
      promoRef = db.collection("promoCodes").doc(promoCode);
      const promoSnap = await tx.get(promoRef);
      if (!promoSnap.exists) throw new Error("Token promocional não encontrado.");
      promoData = promoSnap.data();
      if (promoData?.status !== "reserved" || promoData.reservedSiteId !== siteId || promoData.reservationId !== pending.reservationId) {
        throw new Error("A reserva do token promocional não confere.");
      }
    }
    const now = new Date(payment.date_approved || Date.now());
    const currentDue = pending.renewal && site.subscription?.nextPaymentDate?.toDate ? site.subscription.nextPaymentDate.toDate() : null;
    const baseDate = currentDue && currentDue.getTime() > now.getTime() ? currentDue : now;
    const nextDate = addMonths(baseDate, 1);
    const currentPromoMonths = Math.max(0, Number(site.subscription?.promoMonthsRemaining ?? 0));
    const activeDiscount = Number(pending.discountPercent ?? site.subscription?.promoDiscountPercent ?? 0);
    const usesToken = !!promoCode;
    const monthsTotal = usesToken ? Math.max(1, Number(pending.discountMonths ?? 1)) : currentPromoMonths;
    const remaining = Math.max(0, monthsTotal - 1);
    const baseAmount = Number(pending.baseAmount ?? site.subscription?.baseAmount ?? site.subscription?.amount ?? paidAmount);
    const nextAmount = remaining > 0 && activeDiscount > 0
      ? Number((baseAmount * (100 - activeDiscount) / 100).toFixed(2))
      : baseAmount;
    if (promoRef && promoData) {
      tx.update(promoRef, {
        status: "used",
        usedByUid: promoData.reservedByUid,
        usedByEmail: site.ownerEmail ?? "",
        usedByPhone: site.whatsapp ?? "",
        usedSiteId: siteId,
        usedSiteName: site.businessName || site.content?.brandName || "",
        usedAt: FieldValue.serverTimestamp(),
        usedPaymentId: String(payment.id),
        reservedByUid: FieldValue.delete(), reservedSiteId: FieldValue.delete(), reservationId: FieldValue.delete(), reservedAt: FieldValue.delete(), reservedUntil: FieldValue.delete(),
      });
    }
    const subscriptionPatch: Record<string, unknown> = {
      "subscription.status": "manual",
      "subscription.autoRenew": false,
      "subscription.paymentMethod": "pix",
      "subscription.amount": nextAmount,
      "subscription.baseAmount": baseAmount,
      "subscription.nextPaymentDate": Timestamp.fromDate(nextDate),
      "subscription.startedAt": site.subscription?.startedAt ?? Timestamp.fromDate(now),
      "subscription.lastPaymentAt": Timestamp.fromDate(now),
      "subscription.lastPaymentStatus": "approved",
      "subscription.cancelRequestedAt": null,
      "subscription.promoDiscountPercent": remaining > 0 ? activeDiscount : FieldValue.delete(),
      "subscription.promoMonthsRemaining": remaining > 0 ? remaining : FieldValue.delete(),
      status: "active",
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (site.subscription?.pendingPix) subscriptionPatch["subscription.pendingPix"] = FieldValue.delete();
    tx.update(siteRef, subscriptionPatch);
    tx.set(billingRef, { pendingPix: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(paymentRef, { ...paymentEvent(siteId, site, payment), ...(promoCode ? { promoCode } : {}), id: String(payment.id) }, { merge: true });
  });
  return true;
}

export async function processMpPayment(paymentId: string, accessToken?: string) {
  const credentials = accessToken ? { accessToken } : await getMpCredentials();
  const payment = await mpRequest<any>(credentials.accessToken, `/v1/payments/${encodeURIComponent(paymentId)}`);
  const isPix = payment.payment_method_id === "pix" || payment.payment_type_id === "bank_transfer";
  if (isPix) {
    if (payment.status === "approved") await applyApprovedPix(payment);
    else await updateNonApprovedPayment(payment);
    return payment;
  }
  await updateCardPayment(payment, credentials.accessToken);
  return payment;
}

async function updateNonApprovedPayment(payment: any) {
  const db = getAdminDb();
  const siteId = String(payment.metadata?.vitrion_site_id || payment.external_reference || "");
  if (!siteId) return;
  const siteRef = db.collection("sites").doc(siteId);
  const billingRef = db.collection("privateBilling").doc(siteId);
  const paymentRef = db.collection("payments").doc(String(payment.id));
  await db.runTransaction(async tx => {
    const [siteSnap, paymentSnap, billingSnap] = await Promise.all([tx.get(siteRef), tx.get(paymentRef), tx.get(billingRef)]);
    if (!siteSnap.exists) return;
    const site = siteSnap.data()!;
    const status = paymentStatus(String(payment.status ?? "pending"));
    if (paymentSnap.exists && paymentSnap.data()?.status === status) return;
    tx.set(paymentRef, { ...paymentEvent(siteId, site, payment), id: String(payment.id) }, { merge: true });
    const pending = billingSnap.data()?.pendingPix ?? site.subscription?.pendingPix;
    if (pending && String(pending.paymentId) === String(payment.id) && status !== "pending") {
      if (site.subscription?.pendingPix) tx.update(siteRef, { "subscription.pendingPix": FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
      tx.set(billingRef, { pendingPix: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
  });
}

async function updateCardPayment(payment: any, accessToken: string) {
  const db = getAdminDb();
  let siteId = String(payment.external_reference ?? payment.metadata?.vitrion_site_id ?? "");
  let preapproval: any = null;
  if (payment.preapproval_id) {
    preapproval = await mpRequest<any>(accessToken, `/preapproval/${encodeURIComponent(String(payment.preapproval_id))}`);
    siteId ||= String(preapproval?.external_reference ?? "");
  }
  if (!siteId) return;
  const siteRef = db.collection("sites").doc(siteId);
  const paymentRef = db.collection("payments").doc(String(payment.id));
  const billingRef = db.collection("privateBilling").doc(siteId);
  let shouldUpdatePreapproval = false;
  let nextAmount = 0;
  await db.runTransaction(async tx => {
    const [siteSnap, paymentSnap, billingSnap] = await Promise.all([tx.get(siteRef), tx.get(paymentRef), tx.get(billingRef)]);
    if (!siteSnap.exists) return;
    const site = siteSnap.data()!;
    const newStatus = paymentStatus(String(payment.status ?? "pending"));
    const previousStatus = paymentSnap.exists ? String(paymentSnap.data()?.status ?? "") : "";
    if (payment.status !== "approved") {
      tx.set(paymentRef, { ...paymentEvent(siteId, site, payment), id: String(payment.id) }, { merge: true });
      tx.update(siteRef, { "subscription.lastPaymentStatus": newStatus, "subscription.lastPaymentAt": Timestamp.now(), updatedAt: FieldValue.serverTimestamp() });
      return;
    }
    if (previousStatus === "approved") return;
    const billing = billingSnap.data() ?? {};
    const pendingPromo = billing.pendingCardPromo;
    const appliesPendingPromo = !!pendingPromo?.code && String(pendingPromo.preapprovalId ?? "") === String(payment.preapproval_id ?? "");
    const promoRef = appliesPendingPromo ? db.collection("promoCodes").doc(String(pendingPromo.code)) : null;
    const promoSnap = promoRef ? await tx.get(promoRef) : null;
    const promoData = promoSnap?.data();
    if (appliesPendingPromo && (!promoSnap?.exists || promoData?.status !== "reserved" || promoData.reservationId !== pendingPromo.reservationId || promoData.reservedSiteId !== siteId)) {
      throw new Error("O pagamento foi aprovado, mas a reserva promocional não confere; é necessária reconciliação administrativa.");
    }
    const remaining = appliesPendingPromo
      ? Math.max(1, Number(pendingPromo.months) || 1)
      : Math.max(0, Number(site.subscription?.promoMonthsRemaining ?? 0));
    const nextRemaining = Math.max(0, remaining - 1);
    const baseAmount = Number(site.subscription?.baseAmount ?? site.subscription?.amount ?? 99);
    const nextDate = preapproval?.next_payment_date ? new Date(preapproval.next_payment_date) : addMonths(new Date(), 1);
    const patch: Record<string, unknown> = {
      status: "active",
      "subscription.autoRenew": preapproval?.status === "authorized",
      "subscription.lastPaymentStatus": "approved",
      "subscription.lastPaymentAt": Timestamp.fromDate(new Date(payment.date_approved || Date.now())),
      "subscription.nextPaymentDate": Timestamp.fromDate(nextDate),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (remaining > 0) {
      const discountPercent = appliesPendingPromo ? Number(pendingPromo.discountPercent) : Number(site.subscription?.promoDiscountPercent ?? 0);
      patch["subscription.promoMonthsRemaining"] = nextRemaining > 0 ? nextRemaining : FieldValue.delete();
      patch["subscription.promoDiscountPercent"] = nextRemaining > 0 && discountPercent > 0 ? discountPercent : FieldValue.delete();
      patch["subscription.amount"] = nextRemaining > 0 && discountPercent > 0
        ? Number((baseAmount * (100 - discountPercent) / 100).toFixed(2))
        : baseAmount;
      if (!nextRemaining) {
        shouldUpdatePreapproval = !!payment.preapproval_id;
        nextAmount = baseAmount;
      }
    }
    tx.set(paymentRef, { ...paymentEvent(siteId, site, payment), ...(appliesPendingPromo ? { promoCode: String(pendingPromo.code) } : {}), id: String(payment.id) }, { merge: true });
    if (promoRef && promoData) {
      tx.update(promoRef, {
        status: "used", usedByUid: promoData.reservedByUid, usedByEmail: site.ownerEmail ?? "", usedByPhone: site.whatsapp ?? "",
        usedSiteId: siteId, usedSiteName: site.businessName || site.content?.brandName || "", usedAt: FieldValue.serverTimestamp(),
        usedPaymentId: String(payment.id), reservedByUid: FieldValue.delete(), reservedSiteId: FieldValue.delete(),
        reservationId: FieldValue.delete(), reservedAt: FieldValue.delete(), reservedUntil: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(billingRef, { pendingCardPromo: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    tx.update(siteRef, patch);
  });
  if (shouldUpdatePreapproval && payment.preapproval_id) {
    await mpRequest(accessToken, `/preapproval/${encodeURIComponent(String(payment.preapproval_id))}`, "PUT", {
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: Number(nextAmount.toFixed(2)), currency_id: "BRL" },
    }).catch(() => undefined);
  }
}

export async function verifyAndHandleWebhook(req: RequestLike, body: Record<string, any>) {
  const credentials = await getMpCredentials();
  const signature = header(req, "x-signature");
  const requestId = header(req, "x-request-id");
  const query = req.query ?? {};
  const dataId = String(query["data.id"] ?? query.id ?? body.data?.id ?? "");
  if (!verifyMpWebhookSignature(signature, requestId, dataId, credentials.webhookSecret)) {
    throw Object.assign(new Error("Assinatura do webhook inválida."), { status: 401 });
  }
  const type = String(query.type ?? query.topic ?? body.type ?? "");
  if (type === "payment" || body.action?.startsWith("payment.")) {
    await processMpPayment(dataId, credentials.accessToken);
  } else if (type === "subscription_preapproval" || type === "subscription_authorized_payment") {
    await processSubscriptionWebhook(type, dataId, credentials.accessToken);
  }
}

async function processSubscriptionWebhook(type: string, id: string, accessToken: string) {
  const db = getAdminDb();
  if (type === "subscription_authorized_payment") {
    const authorized = await mpRequest<any>(accessToken, `/authorized_payments/${encodeURIComponent(id)}`);
    const paymentId = authorized?.payment_id || authorized?.payment?.id;
    if (paymentId) await processMpPayment(String(paymentId), accessToken);
    return;
  }
  const pre = await mpRequest<any>(accessToken, `/preapproval/${encodeURIComponent(id)}`);
  if (!pre?.external_reference) return;
  const siteId = String(pre.external_reference);
  const siteRef = db.collection("sites").doc(siteId);
  const billingRef = db.collection("privateBilling").doc(siteId);
  await db.runTransaction(async tx => {
    const [snap, billingSnap] = await Promise.all([tx.get(siteRef), tx.get(billingRef)]);
    if (!snap.exists) return;
    const site = snap.data()!;
    if (String(site.subscription?.mpPreapprovalId ?? "") !== String(pre.id)) return;
    const billing = billingSnap.data() ?? {};
    const pendingPromo = billing.pendingCardPromo;
    let promoSnap: FirebaseFirestore.DocumentSnapshot | null = null;
    let promoRef: FirebaseFirestore.DocumentReference | null = null;
    let promoData: any = null;
    if (pendingPromo?.preapprovalId === String(pre.id) && pendingPromo.code) {
      promoRef = db.collection("promoCodes").doc(String(pendingPromo.code));
      promoSnap = await tx.get(promoRef);
      promoData = promoSnap.data();
    }
    const patch: Record<string, unknown> = { "subscription.status": pre.status ?? "", updatedAt: FieldValue.serverTimestamp() };
    if (pre.status === "authorized") {
      patch["subscription.autoRenew"] = true;
      if (pre.next_payment_date) patch["subscription.nextPaymentDate"] = Timestamp.fromDate(new Date(pre.next_payment_date));
      if (promoRef && promoSnap?.exists && promoData?.status === "reserved" && promoData.reservationId === pendingPromo.reservationId && promoData.reservedSiteId === siteId) {
        patch["subscription.promoDiscountPercent"] = Number(pendingPromo.discountPercent);
        patch["subscription.promoMonthsRemaining"] = Number(pendingPromo.months);
      } else if (promoRef && !(promoData?.status === "used" && promoData.usedPaymentId === `preapproval:${pre.id}`)) {
        throw new Error("Não foi possível confirmar o token promocional desta assinatura.");
      }
    }
    if (["cancelled", "canceled", "paused", "rejected"].includes(String(pre.status))) {
      patch["subscription.autoRenew"] = false;
      if (promoRef && promoSnap?.exists && promoData?.status === "reserved" && promoData.reservationId === pendingPromo.reservationId) {
        tx.update(promoRef, { status: "available", reservedByUid: FieldValue.delete(), reservedSiteId: FieldValue.delete(), reservationId: FieldValue.delete(), reservedAt: FieldValue.delete(), reservedUntil: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
      }
    }
    tx.update(siteRef, patch);
    if (pendingPromo?.preapprovalId === String(pre.id) && ["cancelled", "canceled", "paused", "rejected"].includes(String(pre.status))) {
      tx.set(billingRef, { pendingCardPromo: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
  });
}
