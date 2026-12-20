/**
 * Camada de dados 100% Firebase (Firestore) do Vitrion Sites.
 *
 * Coleções:
 *  - public/config            configuração pública da vitrine (preço, chave pública MP...)
 *  - private/mercadopago      credenciais do Mercado Pago (somente administradores)
 *  - businesses/{uid}         perfil do cliente
 *  - sites/{id}               site comprado (conteúdo, assinatura, status)
 *  - sites/{id}/images/{key}  imagens em base64 (para caber no plano gratuito)
 *  - payments/{id}            histórico de pagamentos (aprovados, recusados...)
 *  - admins/{uid}             administradores extras
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
  type DocumentData,
  type FirestoreError,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";
export { Timestamp } from "firebase/firestore";
import type { SiteContent } from "@shared/siteContent";

export const ADMIN_EMAILS = ["excellentservices.excel@gmail.com"];
export const OWNER_CONTACT_EMAIL = "excellentservices.excel@gmail.com";

export const isAdminEmail = (email?: string | null) =>
  !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase());

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type RawSiteStatus = "pending" | "active" | "canceled";
export type EffectiveStatus = "pending" | "active" | "expiring" | "expired" | "canceled" | "blocked" | "unpaid";

export interface Subscription {
  mpPreapprovalId?: string;
  /** authorized | pending | paused | cancelled | manual */
  status?: string;
  nextPaymentDate?: Date | null;
  startedAt?: Date | null;
  amount?: number;
  baseAmount?: number;
  paymentMethod?: "credit_card" | "pix" | string;
  promoDiscountPercent?: number;
  promoMonthsRemaining?: number;
  autoRenew?: boolean;
  cancelRequestedAt?: Date | null;
  lastPaymentStatus?: string;
  lastPaymentAt?: Date | null;
  cardBrand?: string;
  statusDetail?: string;
}

export interface Site {
  id: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  nicheSlug: string;
  palette: string;
  whatsapp: string;
  businessName: string;
  content: SiteContent;
  status: RawSiteStatus;
  blockedByAdmin?: boolean;
  graceDays: number;
  subscription: Subscription;
  adminNote?: string;
  createdBy?: "client" | "admin";
  lastEditedBy?: "owner" | "admin";
  lastEditedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export type PaymentStatus = "approved" | "rejected" | "pending" | "refunded" | "canceled";

export interface PaymentEvent {
  id: string;
  siteId: string;
  ownerUid: string;
  ownerEmail: string;
  clientName: string;
  clientWhatsapp: string;
  siteName: string;
  nicheSlug: string;
  amount: number;
  status: PaymentStatus;
  statusDetail?: string;
  method?: string;
  cardBrand?: string;
  cardLast4?: string;
  mpPaymentId?: string;
  mpPreapprovalId?: string;
  source: "checkout" | "mercadopago" | "admin";
  date?: Date | null;
  createdAt?: Date | null;
  resolved?: boolean;
  resolvedAt?: Date | null;
}

export type PromoCodeStatus = "available" | "reserved" | "used" | "canceled";
export interface PromoCode {
  code: string;
  discountPercent: number;
  months: number;
  status: PromoCodeStatus;
  createdAt?: Date | null;
  createdBy?: string;
  usedAt?: Date | null;
  usedByEmail?: string;
  usedByPhone?: string;
  usedSiteName?: string;
  usedSiteId?: string;
  reservedUntil?: Date | null;
}

export interface PublicConfig {
  price: number;
  priceLabel: string;
  graceDays: number;
  supportWhatsapp: string;
  brandName: string;
  mpPublicKey: string;
  checkoutEnabled: boolean;
  subscriptionLink: string;
  maintenanceMessage: string;
}

export interface MpCredentials {
  publicKey: string;
  accessToken: string;
  env: "production" | "test";
  lastSyncAt?: Date | null;
  lastTestAt?: Date | null;
  lastTestOk?: boolean | null;
  lastTestMessage?: string;
  webhookSecret?: string;
}

export const DEFAULT_PUBLIC_CONFIG: PublicConfig = {
  price: 99,
  priceLabel: "",
  graceDays: 0,
  supportWhatsapp: "5511999999999",
  brandName: "Vitrion Sites",
  mpPublicKey: "",
  checkoutEnabled: true,
  subscriptionLink: "",
  maintenanceMessage: "",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const toDate = (v: unknown): Date | null => {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (v instanceof Timestamp) return v.toDate();
  if (typeof v === "object" && v && "seconds" in (v as any)) return new Date((v as any).seconds * 1000);
  if (typeof v === "string") {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
};

export const DAY = 86400000;

export function addMonths(date: Date, months: number) {
  const d = new Date(date.getTime());
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY);
}

export const makeId = (size = 10) => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let out = "";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  bytes.forEach(b => (out += alphabet[b % alphabet.length]));
  return out;
};

const PROMO_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const makePromoCode = (size = 12) => {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => PROMO_ALPHABET[b % PROMO_ALPHABET.length]).join("");
};

export function normalizeSite(id: string, data: DocumentData): Site {
  const publicSubscription = { ...(data.subscription ?? {}) };
  for (const key of ["pendingPix", "payerEmail", "payerName", "payerCpf", "cardLast4"]) delete publicSubscription[key];
  return {
    id,
    ownerUid: data.ownerUid ?? "",
    ownerEmail: (data.ownerEmail ?? "").toLowerCase(),
    ownerName: data.ownerName ?? "",
    nicheSlug: data.nicheSlug ?? "",
    palette: data.palette ?? "azul",
    whatsapp: data.whatsapp ?? "",
    businessName: data.businessName ?? data.content?.brandName ?? "",
    content: (data.content ?? {}) as SiteContent,
    status: data.status ?? "pending",
    blockedByAdmin: !!data.blockedByAdmin,
    graceDays: Number(data.graceDays ?? 0),
    subscription: {
      ...publicSubscription,
      nextPaymentDate: toDate(data.subscription?.nextPaymentDate),
      startedAt: toDate(data.subscription?.startedAt),
      lastPaymentAt: toDate(data.subscription?.lastPaymentAt),
      cancelRequestedAt: toDate(data.subscription?.cancelRequestedAt),
    },
    adminNote: data.adminNote ?? "",
    createdBy: data.createdBy ?? "client",
    lastEditedBy: data.lastEditedBy,
    lastEditedAt: toDate(data.lastEditedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export function computeStatus(site: Pick<Site, "status" | "blockedByAdmin" | "graceDays" | "subscription">, now = new Date()): EffectiveStatus {
  if (site.blockedByAdmin) return "blocked";
  const sub = site.subscription ?? {};
  if (site.status === "canceled" || sub.status === "cancelled" || sub.status === "canceled") return "canceled";
  if (!sub.nextPaymentDate) return "pending";
  const limit = sub.nextPaymentDate.getTime() + (site.graceDays || 0) * DAY;
  if (now.getTime() > limit) return site.status === "active" ? "expired" : "unpaid";
  if (site.status !== "active") return "pending";
  if (limit - now.getTime() < 5 * DAY) return "expiring";
  return "active";
}

export const isLive = (site: Site, now = new Date()) => {
  const s = computeStatus(site, now);
  return s === "active" || s === "expiring";
};

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  active: "No ar",
  expiring: "Vence em breve",
  expired: "Vencido",
  unpaid: "Aguardando pagamento",
  pending: "Aguardando pagamento",
  canceled: "Cancelado",
  blocked: "Suspenso",
};

/* ------------------------------------------------------------------ */
/* Configuração pública                                                */
/* ------------------------------------------------------------------ */

export async function getPublicConfig(): Promise<PublicConfig> {
  try {
    const snap = await getDoc(doc(firebaseDb, "public", "config"));
    return { ...DEFAULT_PUBLIC_CONFIG, ...(snap.exists() ? snap.data() : {}) } as PublicConfig;
  } catch {
    return DEFAULT_PUBLIC_CONFIG;
  }
}

export function subscribePublicConfig(cb: (c: PublicConfig) => void) {
  return onSnapshot(
    doc(firebaseDb, "public", "config"),
    snap => cb({ ...DEFAULT_PUBLIC_CONFIG, ...(snap.exists() ? snap.data() : {}) } as PublicConfig),
    () => cb(DEFAULT_PUBLIC_CONFIG),
  );
}

export async function savePublicConfig(patch: Partial<PublicConfig>) {
  await setDoc(doc(firebaseDb, "public", "config"), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

export async function getMpCredentials(): Promise<MpCredentials | null> {
  try {
    const snap = await getDoc(doc(firebaseDb, "private", "mercadopago"));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      publicKey: d.publicKey ?? "",
      accessToken: d.accessToken ?? "",
      env: d.env ?? "production",
      lastSyncAt: toDate(d.lastSyncAt),
      lastTestAt: toDate(d.lastTestAt),
      lastTestOk: d.lastTestOk ?? null,
      lastTestMessage: d.lastTestMessage ?? "",
      webhookSecret: d.webhookSecret ?? "",
    };
  } catch {
    return null;
  }
}

export async function saveMpCredentials(patch: Partial<MpCredentials>) {
  await setDoc(doc(firebaseDb, "private", "mercadopago"), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

/* ------------------------------------------------------------------ */
/* Perfil                                                              */
/* ------------------------------------------------------------------ */

export async function upsertBusinessProfile(user: { uid: string; email: string | null; displayName: string | null }) {
  const ref = doc(firebaseDb, "businesses", user.uid);
  const email = (user.email ?? "").toLowerCase();
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerUid: user.uid,
        email,
        name: user.displayName ?? "",
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, { lastSeenAt: serverTimestamp(), email, ...(snap.data().name ? {} : { name: user.displayName ?? "" }) }, { merge: true });
    }
  } catch {
    /* sem permissão ou offline */
  }
}

export async function getBusinessProfile(uid: string) {
  const snap = await getDoc(doc(firebaseDb, "businesses", uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveBusinessProfile(uid: string, patch: { name?: string; phone?: string; email?: string }) {
  await setDoc(doc(firebaseDb, "businesses", uid), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

/* ------------------------------------------------------------------ */
/* Sites                                                               */
/* ------------------------------------------------------------------ */

export async function createDraftSite(params: {
  user: { uid: string; email: string | null; displayName: string | null };
  nicheSlug: string;
  palette: string;
  whatsapp: string;
  businessName?: string;
}): Promise<string> {
  const id = makeId(10);
  await setDoc(doc(firebaseDb, "sites", id), {
    ownerUid: params.user.uid,
    ownerEmail: (params.user.email ?? "").toLowerCase(),
    ownerName: params.user.displayName ?? "",
    nicheSlug: params.nicheSlug,
    palette: params.palette,
    whatsapp: params.whatsapp,
    businessName: params.businessName ?? "",
    content: {},
    status: "pending",
    blockedByAdmin: false,
    graceDays: DEFAULT_PUBLIC_CONFIG.graceDays,
    subscription: { autoRenew: true },
    createdBy: "client",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

/** Site criado manualmente pelo administrador (o dono assume ao entrar com o e-mail). */
export async function createAdminSite(params: {
  admin: { uid: string; email: string | null };
  ownerEmail: string;
  ownerUid?: string;
  ownerName: string;
  whatsapp: string;
  businessName: string;
  nicheSlug: string;
  palette: string;
  days?: number;
}) {
  const id = makeId(10);
  const now = new Date();
  const data: DocumentData = {
    ownerUid: params.ownerUid ?? "",
    ownerEmail: params.ownerEmail.trim().toLowerCase(),
    ownerName: params.ownerName,
    nicheSlug: params.nicheSlug,
    palette: params.palette,
    whatsapp: params.whatsapp,
    businessName: params.businessName,
    content: { brandName: params.businessName },
    status: params.days ? "active" : "pending",
    blockedByAdmin: false,
    graceDays: DEFAULT_PUBLIC_CONFIG.graceDays,
    subscription: params.days
      ? { status: "manual", autoRenew: false, startedAt: Timestamp.fromDate(now), nextPaymentDate: Timestamp.fromDate(addDays(now, params.days)) }
      : { autoRenew: true },
    createdBy: "admin",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(firebaseDb, "sites", id), data);
  return id;
}

export async function getSite(id: string): Promise<Site | null> {
  const snap = await getDoc(doc(firebaseDb, "sites", id));
  return snap.exists() ? normalizeSite(snap.id, snap.data()) : null;
}

export function subscribeSite(id: string, cb: (site: Site | null, error?: FirestoreError) => void) {
  return onSnapshot(
    doc(firebaseDb, "sites", id),
    snap => cb(snap.exists() ? normalizeSite(snap.id, snap.data()) : null),
    err => cb(null, err),
  );
}

export async function getSiteImages(siteId: string): Promise<Record<string, string>> {
  const snap = await getDocs(collection(firebaseDb, "sites", siteId, "images"));
  const out: Record<string, string> = {};
  snap.forEach(d => {
    const data = d.data();
    if (data?.data) out[d.id] = data.data;
  });
  return out;
}

export function subscribeSiteImages(siteId: string, cb: (images: Record<string, string>) => void) {
  return onSnapshot(
    collection(firebaseDb, "sites", siteId, "images"),
    snap => {
      const out: Record<string, string> = {};
      snap.forEach(d => {
        const data = d.data();
        if (data?.data) out[d.id] = data.data;
      });
      cb(out);
    },
    () => cb({}),
  );
}

/**
 * Salva conteúdo do site. `assets` contém imagens novas (data URL) por chave;
 * `null` remove a imagem. As referências "@img:chave" no conteúdo ligam aos arquivos.
 */
export async function saveSiteContent(
  siteId: string,
  data: { palette?: string; whatsapp?: string; businessName?: string; content: SiteContent },
  assets: Record<string, string | null>,
  editor: "owner" | "admin",
) {
  const patch: DocumentData = {
    content: data.content,
    updatedAt: serverTimestamp(),
    lastEditedBy: editor,
    lastEditedAt: serverTimestamp(),
  };
  if (data.palette) patch.palette = data.palette;
  if (data.whatsapp) patch.whatsapp = data.whatsapp;
  if (data.businessName !== undefined) patch.businessName = data.businessName;
  await updateDoc(doc(firebaseDb, "sites", siteId), patch);

  const entries = Object.entries(assets);
  if (!entries.length) return;
  const batch = writeBatch(firebaseDb);
  for (const [key, value] of entries) {
    const ref = doc(firebaseDb, "sites", siteId, "images", key);
    if (value === null) batch.delete(ref);
    else
      batch.set(ref, {
        data: value,
        bytes: Math.round((value.length * 3) / 4),
        updatedAt: serverTimestamp(),
      });
  }
  await batch.commit();
}

export async function activateSubscription(
  siteId: string,
  sub: {
    mpPreapprovalId: string;
    amount: number;
    nextPaymentDate: Date;
    cardBrand?: string;
    status?: string;
  },
) {
  await updateDoc(doc(firebaseDb, "sites", siteId), {
    status: "active",
    "subscription.mpPreapprovalId": sub.mpPreapprovalId,
    "subscription.status": sub.status ?? "authorized",
    "subscription.amount": sub.amount,
    "subscription.autoRenew": true,
    "subscription.nextPaymentDate": Timestamp.fromDate(sub.nextPaymentDate),
    "subscription.startedAt": serverTimestamp(),
    "subscription.lastPaymentStatus": "approved",
    "subscription.lastPaymentAt": serverTimestamp(),
    "subscription.cancelRequestedAt": null,
    "subscription.statusDetail": "",
    ...(sub.cardBrand ? { "subscription.cardBrand": sub.cardBrand } : {}),
    updatedAt: serverTimestamp(),
  });
}

/** Cliente pediu para cancelar: o site segue até o vencimento e não renova. */
export async function requestCancellation(siteId: string) {
  await updateDoc(doc(firebaseDb, "sites", siteId), {
    "subscription.autoRenew": false,
    "subscription.cancelRequestedAt": serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function undoCancellation(siteId: string) {
  await updateDoc(doc(firebaseDb, "sites", siteId), {
    "subscription.autoRenew": true,
    "subscription.cancelRequestedAt": null,
    updatedAt: serverTimestamp(),
  });
}

export async function adminUpdateSite(siteId: string, patch: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, "sites", siteId), { ...patch, updatedAt: serverTimestamp() });
}

export async function adminExtend(siteId: string, days: number, from?: Date | null) {
  const base = from && from.getTime() > Date.now() ? from : new Date();
  await adminUpdateSite(siteId, {
    status: "active",
    "subscription.nextPaymentDate": Timestamp.fromDate(addDays(base, days)),
    "subscription.lastPaymentStatus": "approved",
    "subscription.lastPaymentAt": serverTimestamp(),
  });
}

export async function adminSetNextDate(siteId: string, date: Date) {
  await adminUpdateSite(siteId, {
    status: "active",
    "subscription.nextPaymentDate": Timestamp.fromDate(date),
  });
}

export async function deleteSite(siteId: string) {
  const images = await getDocs(collection(firebaseDb, "sites", siteId, "images")).catch(() => null);
  if (images) {
    const batch = writeBatch(firebaseDb);
    images.forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(doc(firebaseDb, "sites", siteId));
}

/** Associa ao usuário os sites criados pelo administrador com o e-mail dele. */
export async function claimSitesFor(uid: string, email: string) {
  if (!email) return 0;
  const lower = email.trim().toLowerCase();
  const snap = await getDocs(query(collection(firebaseDb, "sites"), where("ownerEmail", "==", lower))).catch(() => null);
  if (!snap) return 0;
  let claimed = 0;
  for (const d of snap.docs) {
    const data = d.data();
    if (!data.ownerUid) {
      await updateDoc(d.ref, { ownerUid: uid, updatedAt: serverTimestamp() }).catch(() => undefined);
      claimed++;
    }
  }
  return claimed;
}

export function subscribeMySites(uid: string, cb: (sites: Site[]) => void, onError?: (e: FirestoreError) => void) {
  return onSnapshot(
    query(collection(firebaseDb, "sites"), where("ownerUid", "==", uid)),
    snap => cb(snap.docs.map(d => normalizeSite(d.id, d.data()))),
    onError,
  );
}

export function subscribeAllSites(cb: (sites: Site[]) => void, onError?: (e: FirestoreError) => void) {
  return onSnapshot(
    collection(firebaseDb, "sites"),
    snap => cb(snap.docs.map(d => normalizeSite(d.id, d.data()))),
    onError,
  );
}

/* ------------------------------------------------------------------ */
/* Pagamentos                                                          */
/* ------------------------------------------------------------------ */

export async function addPaymentEvent(event: Omit<PaymentEvent, "id" | "createdAt" | "date"> & { date?: Date | null }) {
  const ref = doc(collection(firebaseDb, "payments"));
  await setDoc(ref, {
    ...event,
    date: Timestamp.fromDate(event.date ?? new Date()),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function paymentExists(mpPaymentId: string) {
  const snap = await getDocs(query(collection(firebaseDb, "payments"), where("mpPaymentId", "==", mpPaymentId))).catch(() => null);
  return !!snap && !snap.empty;
}

export async function updatePayment(id: string, patch: Partial<PaymentEvent> & Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, "payments", id), patch as DocumentData);
}

const normalizePayment = (id: string, d: DocumentData): PaymentEvent => ({
  id,
  siteId: d.siteId ?? "",
  ownerUid: d.ownerUid ?? "",
  ownerEmail: d.ownerEmail ?? "",
  clientName: d.clientName ?? "",
  clientWhatsapp: d.clientWhatsapp ?? "",
  siteName: d.siteName ?? "",
  nicheSlug: d.nicheSlug ?? "",
  amount: Number(d.amount ?? 0),
  status: d.status ?? "pending",
  statusDetail: d.statusDetail ?? "",
  method: d.method ?? "",
  cardBrand: d.cardBrand ?? "",
  cardLast4: d.cardLast4 ?? "",
  mpPaymentId: d.mpPaymentId ?? "",
  mpPreapprovalId: d.mpPreapprovalId ?? "",
  source: d.source ?? "checkout",
  date: toDate(d.date),
  createdAt: toDate(d.createdAt),
  resolved: !!d.resolved,
  resolvedAt: toDate(d.resolvedAt),
});

export function subscribeAllPayments(cb: (payments: PaymentEvent[]) => void, onError?: (e: FirestoreError) => void) {
  return onSnapshot(
    collection(firebaseDb, "payments"),
    snap => {
      const list = snap.docs.map(d => normalizePayment(d.id, d.data()));
      list.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
      cb(list);
    },
    onError,
  );
}

export function subscribeMyPayments(uid: string, cb: (payments: PaymentEvent[]) => void) {
  return onSnapshot(
    query(collection(firebaseDb, "payments"), where("ownerUid", "==", uid)),
    snap => {
      const list = snap.docs.map(d => normalizePayment(d.id, d.data()));
      list.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
      cb(list);
    },
    () => cb([]),
  );
}

/* ------------------------------------------------------------------ */
/* Tokens promocionais — leitura e gestão restritas ao administrador    */
/* ------------------------------------------------------------------ */

const normalizePromoCode = (id: string, data: DocumentData): PromoCode => ({
  code: id,
  discountPercent: Number(data.discountPercent ?? 0),
  months: Number(data.months ?? 1),
  status: data.status ?? "available",
  createdAt: toDate(data.createdAt),
  createdBy: data.createdBy ?? "",
  usedAt: toDate(data.usedAt),
  usedByEmail: data.usedByEmail ?? "",
  usedByPhone: data.usedByPhone ?? "",
  usedSiteName: data.usedSiteName ?? "",
  usedSiteId: data.usedSiteId ?? "",
  reservedUntil: toDate(data.reservedUntil),
});

export function subscribePromoCodes(cb: (codes: PromoCode[]) => void, onError?: (e: FirestoreError) => void) {
  return onSnapshot(collection(firebaseDb, "promoCodes"), snap => {
    const list = snap.docs.map(d => normalizePromoCode(d.id, d.data()));
    list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
    cb(list);
  }, onError);
}

export async function generatePromoCodes(params: { count: number; discountPercent: number; months: number; createdBy: string }) {
  const count = Math.max(1, Math.min(450, Math.floor(params.count)));
  const discountPercent = Math.max(1, Math.min(99, Math.floor(params.discountPercent)));
  const months = Math.max(1, Math.min(120, Math.floor(params.months)));
  const codes = new Set<string>();
  while (codes.size < count) codes.add(makePromoCode());
  const list = [...codes];
  for (let i = 0; i < list.length; i += 450) {
    const batch = writeBatch(firebaseDb);
    for (const code of list.slice(i, i + 450)) {
      batch.set(doc(firebaseDb, "promoCodes", code), {
        code,
        discountPercent,
        months,
        status: "available",
        createdBy: params.createdBy,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return list;
}

export async function cancelPromoCode(code: string) {
  const ref = doc(firebaseDb, "promoCodes", code);
  await runTransaction(firebaseDb, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Token não encontrado.");
    const data = snap.data();
    if (data.status === "used" || data.status === "canceled") throw new Error("Este token já foi usado ou anulado.");
    if (data.status === "reserved") {
      const reservedUntil = toDate(data.reservedUntil);
      const safeToCancelAt = (reservedUntil?.getTime() ?? Number.POSITIVE_INFINITY) + 30 * 60 * 1000;
      if (Date.now() < safeToCancelAt) throw new Error("Este token está protegido enquanto existe uma tentativa de pagamento. Tente anulá-lo depois da reserva expirar.");
    }
    tx.update(ref, { status: "canceled", canceledAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
}

/* ------------------------------------------------------------------ */
/* Administradores                                                     */
/* ------------------------------------------------------------------ */

export async function listAdmins() {
  const snap = await getDocs(collection(firebaseDb, "admins")).catch(() => null);
  return snap ? snap.docs.map(d => ({ uid: d.id, ...(d.data() as { email?: string }) })) : [];
}

export async function addAdmin(uid: string, email: string) {
  await setDoc(doc(firebaseDb, "admins", uid), { email: email.toLowerCase(), createdAt: serverTimestamp() });
}

export async function removeAdmin(uid: string) {
  await deleteDoc(doc(firebaseDb, "admins", uid));
}

export async function findBusinessByEmail(email: string) {
  const snap = await getDocs(query(collection(firebaseDb, "businesses"), where("email", "==", email.trim().toLowerCase()))).catch(() => null);
  if (!snap || snap.empty) return null;
  const d = snap.docs[0];
  return { uid: d.id, ...(d.data() as { name?: string; phone?: string }) };
}
