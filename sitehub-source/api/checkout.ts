import { FieldValue, Timestamp } from "firebase-admin/firestore";
import {
  addMonths,
  getAdminDb,
  getMpCredentials,
  getRequestOrigin,
  mpRequest,
  parseBody,
  randomId,
  releasePromo,
  requireOwnedSite,
  requireUser,
  reservePromo,
  response,
} from "../server/payments-admin";

function amountFor(base: number, percent: number) { return Number((base * (100 - percent) / 100).toFixed(2)); }
function asDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value?.toDate) return value.toDate();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return response(res, 405, { message: "Método não permitido." });
  try {
    const input = parseBody(req.body);
    const user = await requireUser(req);
    const siteId = String(input.siteId ?? "");
    const { ref: siteRef, site } = await requireOwnedSite(user.uid, user.email, user.email_verified === true, siteId);
    const db = getAdminDb();
    const billingRef = db.collection("privateBilling").doc(siteId);
    let billingSnap = await billingRef.get();
    let billing = billingSnap.data() ?? {};
    const legacySubscription = site.subscription ?? {};
    const legacyKeys = ["pendingPix", "payerEmail", "payerName", "payerCpf", "cardLast4", "cardBrand"];
    const legacyData: Record<string, unknown> = {};
    const legacyDelete: Record<string, unknown> = {};
    for (const key of legacyKeys) {
      if (legacySubscription[key] !== undefined) {
        legacyData[key] = legacySubscription[key];
        legacyDelete[`subscription.${key}`] = FieldValue.delete();
      }
    }
    if (Object.keys(legacyData).length) {
      await billingRef.set({ ...legacyData, ownerUid: site.ownerUid ?? user.uid, migratedAt: FieldValue.serverTimestamp() }, { merge: true });
      await siteRef.update({ ...legacyDelete, updatedAt: FieldValue.serverTimestamp() });
      billingSnap = await billingRef.get();
      billing = billingSnap.data() ?? {};
    }
    const action = String(input.action ?? "");

    if (action === "resume-pix") {
      const pending = billing.pendingPix;
      if (!pending?.paymentId) return response(res, 200, { charge: null });
      const expiry = asDate(pending.expiresAt);
      return response(res, 200, { charge: {
        paymentId: String(pending.paymentId), amount: Number(pending.amount), qrCode: String(pending.qrCode ?? ""),
        qrCodeBase64: String(pending.qrCodeBase64 ?? ""),
        expiresAt: expiry?.toISOString() ?? new Date(Date.now() + 30 * 60 * 1000).toISOString(), reused: true,
      } });
    }

    if (action === "reserve-promo") {
      if (site.status === "active" && Number(site.subscription?.promoMonthsRemaining ?? 0) > 0) {
        throw Object.assign(new Error("Já existe uma promoção em andamento neste site."), { status: 409 });
      }
      const priceSnap = await db.doc("public/config").get();
      const baseAmount = Math.max(0, Number(priceSnap.data()?.price ?? 99));
      const reservation = await reservePromo(String(input.code ?? ""), user.uid, siteId);
      return response(res, 200, { ...reservation, baseAmount, amount: amountFor(baseAmount, reservation.discountPercent) });
    }

    if (action === "release-promo") {
      await releasePromo(String(input.code ?? ""), user.uid, siteId, String(input.reservationId ?? ""));
      return response(res, 200, { released: true });
    }

    if (action === "create-pix") {
      const credentials = await getMpCredentials();
      const configSnap = await db.doc("public/config").get();
      const baseAmount = Math.max(1, Number(configSnap.data()?.price ?? 99));
      const promoCode = String(input.promoCode ?? "").trim().toUpperCase();
      const reservationId = String(input.reservationId ?? "");
      let discountPercent = 0;
      let discountMonths = 0;
      if (promoCode) {
        const reserved = await db.collection("promoCodes").doc(promoCode).get();
        const promo = reserved.data();
        const active = reserved.exists && promo?.status === "reserved" && promo.reservedByUid === user.uid && promo.reservedSiteId === siteId && promo.reservationId === reservationId && asDate(promo.reservedUntil)?.getTime()! > Date.now();
        if (!active) throw Object.assign(new Error("A reserva do token expirou. Aplique-o novamente antes de pagar."), { status: 409 });
        discountPercent = Math.max(1, Math.min(99, Number(promo.discountPercent) || 50));
        discountMonths = Math.max(1, Math.min(120, Number(promo.months) || 1));
      } else if (Number(site.subscription?.promoMonthsRemaining ?? 0) > 0) {
        discountPercent = Math.max(1, Math.min(99, Number(site.subscription?.promoDiscountPercent) || 0));
        discountMonths = Math.max(0, Number(site.subscription?.promoMonthsRemaining) || 0);
      }
      const amount = discountPercent ? amountFor(baseAmount, discountPercent) : baseAmount;
      if (amount <= 0) throw Object.assign(new Error("O valor promocional precisa ser maior que zero."), { status: 400 });
      const payerEmail = String(input.email || site.ownerEmail || user.email || "").trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(payerEmail)) throw Object.assign(new Error("Informe um e-mail válido para gerar o Pix."), { status: 400 });
      const requestId = /^[A-Za-z0-9_-]{12,100}$/.test(String(input.attemptId ?? "")) ? String(input.attemptId) : randomId(16);
      const fingerprint = JSON.stringify({ baseAmount, amount, payerEmail, promoCode, reservationId });
      const claim = await db.runTransaction(async tx => {
        const snap = await tx.get(billingRef);
        const data = snap.data() ?? {};
        const pending = data.pendingPix;
        const expiry = asDate(pending?.expiresAt);
        if (pending?.paymentId && expiry && expiry.getTime() > Date.now()) return { kind: "pending" as const, pending };
        const lock = data.pixCreation;
        const lockUntil = asDate(lock?.lockedUntil);
        if (lock?.requestId === requestId) {
          if (lock.fingerprint !== fingerprint) throw Object.assign(new Error("A tentativa Pix anterior ainda está sendo recuperada. Aguarde alguns instantes e tente novamente."), { status: 409 });
          return { kind: "lock" as const, lock };
        }
        if (lockUntil && lockUntil.getTime() > Date.now()) {
          throw Object.assign(new Error("Seu Pix está sendo preparado em outra aba. Aguarde alguns segundos."), { status: 409 });
        }
        const lockData = {
          requestId,
          fingerprint,
          idempotencyKey: randomId(24),
          lockedUntil: Timestamp.fromDate(new Date(Date.now() + 90 * 1000)),
        };
        tx.set(billingRef, { pixCreation: lockData, ownerUid: user.uid, ownerEmail: site.ownerEmail ?? user.email ?? "" }, { merge: true });
        return { kind: "lock" as const, lock: lockData };
      });
      if (claim.kind === "pending") {
        const pending = claim.pending;
        return response(res, 200, {
          paymentId: String(pending.paymentId), amount: Number(pending.amount), qrCode: String(pending.qrCode ?? ""),
          qrCodeBase64: String(pending.qrCodeBase64 ?? ""), expiresAt: asDate(pending.expiresAt)?.toISOString() ?? new Date(Date.now() + 30 * 60 * 1000).toISOString(), reused: true,
        });
      }

      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      const payment = await mpRequest<any>(credentials.accessToken, "/v1/payments", "POST", {
        transaction_amount: amount,
        description: `Vitrion Sites · ${site.businessName || site.nicheSlug || "site"} (mensalidade Pix)`,
        payment_method_id: "pix",
        external_reference: siteId,
        notification_url: `${getRequestOrigin(req)}/api/mp-webhook`,
        date_of_expiration: expiresAt.toISOString(),
        payer: { email: payerEmail },
        metadata: { vitrion_site_id: siteId, vitrion_owner_uid: user.uid, vitrion_promo_code: promoCode || "" },
      }, claim.lock.idempotencyKey);
      const transaction = payment.point_of_interaction?.transaction_data ?? {};
      if (!payment.id || !transaction.qr_code || !transaction.qr_code_base64) {
        throw Object.assign(new Error("O Mercado Pago não retornou o QR Pix completo. Tente novamente."), { status: 502 });
      }
      const paymentId = String(payment.id);
      const paymentRef = db.collection("payments").doc(paymentId);
      const renewing = !!site.subscription?.nextPaymentDate;
      const pendingPix = {
        paymentId, amount, baseAmount, qrCode: String(transaction.qr_code), qrCodeBase64: String(transaction.qr_code_base64),
        expiresAt: Timestamp.fromDate(expiresAt), promoCode, reservationId, discountPercent, discountMonths, renewal: renewing, createdAt: Timestamp.now(),
      };
      const paymentEvent = {
        siteId, ownerUid: site.ownerUid ?? user.uid, ownerEmail: site.ownerEmail ?? user.email ?? "", clientName: site.ownerName ?? "",
        clientWhatsapp: site.whatsapp ?? "", siteName: site.businessName || site.content?.brandName || site.nicheSlug || "Vitrion Sites",
        nicheSlug: site.nicheSlug ?? "", amount, status: "pending", statusDetail: "waiting_transfer", method: "pix", mpPaymentId: paymentId,
        source: "checkout", date: Timestamp.now(), createdAt: FieldValue.serverTimestamp(), promoCode: promoCode || "",
      };
      await db.runTransaction(async tx => {
        const fresh = await tx.get(billingRef);
        if (fresh.data()?.pixCreation?.requestId !== requestId) throw new Error("A tentativa Pix foi substituída. Gere um novo código.");
        tx.set(billingRef, { pendingPix, payerEmail, ownerUid: user.uid, updatedAt: FieldValue.serverTimestamp(), pixCreation: FieldValue.delete() }, { merge: true });
        tx.set(paymentRef, { ...paymentEvent, id: paymentId }, { merge: true });
      });
      return response(res, 200, { paymentId, amount, qrCode: transaction.qr_code, qrCodeBase64: transaction.qr_code_base64, expiresAt: expiresAt.toISOString() });
    }

    if (action === "pix-status") {
      const paymentId = String(input.paymentId ?? "");
      const pending = billing.pendingPix;
      if (!paymentId || String(pending?.paymentId ?? "") !== paymentId) throw Object.assign(new Error("Cobrança Pix não encontrada para este site."), { status: 404 });
      const credentials = await getMpCredentials();
      const payment = await mpRequest<any>(credentials.accessToken, `/v1/payments/${encodeURIComponent(paymentId)}`);
      if (String(payment.external_reference ?? "") !== siteId || String(payment.metadata?.vitrion_site_id ?? "") !== siteId) {
        throw Object.assign(new Error("A cobrança não corresponde a este pedido."), { status: 403 });
      }
      const { processMpPayment } = await import("../server/payments-admin");
      const processed = await processMpPayment(paymentId, credentials.accessToken);
      const exp = asDate(pending.expiresAt);
      return response(res, 200, { status: String(processed.status ?? payment.status), statusDetail: String(processed.status_detail ?? ""), expiresAt: exp?.toISOString() ?? null });
    }

    if (action === "cancel-pix") {
      const paymentId = String(input.paymentId ?? "");
      const pending = billing.pendingPix;
      if (!paymentId || String(pending?.paymentId ?? "") !== paymentId) throw Object.assign(new Error("Cobrança Pix não encontrada."), { status: 404 });
      const credentials = await getMpCredentials();
      const payment = await mpRequest<any>(credentials.accessToken, `/v1/payments/${encodeURIComponent(paymentId)}`);
      if (payment.status === "approved") throw Object.assign(new Error("Este Pix já foi pago e não pode ser cancelado."), { status: 409 });
      if (payment.status === "pending" || payment.status === "in_process") {
        await mpRequest(credentials.accessToken, `/v1/payments/${encodeURIComponent(paymentId)}`, "PUT", { status: "cancelled" });
      }
      await billingRef.set({ pendingPix: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      if (pending.promoCode) await releasePromo(String(pending.promoCode), user.uid, siteId, String(pending.reservationId ?? ""));
      await db.collection("payments").doc(paymentId).set({ status: "canceled", statusDetail: "cancelled_by_payer", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return response(res, 200, { canceled: true });
    }

    if (action === "confirm-card") {
      const preapprovalId = String(input.preapprovalId ?? "");
      if (!/^[A-Za-z0-9_-]{4,100}$/.test(preapprovalId)) throw Object.assign(new Error("Assinatura inválida."), { status: 400 });
      const credentials = await getMpCredentials();
      const pre = await mpRequest<any>(credentials.accessToken, `/preapproval/${encodeURIComponent(preapprovalId)}`);
      if (String(pre.external_reference ?? "") !== siteId) throw Object.assign(new Error("A assinatura não corresponde ao pedido."), { status: 403 });
      if (!['authorized', 'pending', 'in_process'].includes(String(pre.status))) throw Object.assign(new Error("O Mercado Pago não autorizou esta assinatura."), { status: 402 });
      const configSnap = await db.doc("public/config").get();
      const baseAmount = Math.max(1, Number(configSnap.data()?.price ?? 99));
      const promoCode = String(input.promoCode ?? "").trim().toUpperCase();
      const reservationId = String(input.reservationId ?? "");
      let discountPercent = 0;
      let discountMonths = 0;
      let promoRef: FirebaseFirestore.DocumentReference | null = null;
      if (promoCode) {
        const promo = await db.collection("promoCodes").doc(promoCode).get();
        const p = promo.data();
        if (!promo.exists || p?.status !== "reserved" || p.reservedByUid !== user.uid || p.reservedSiteId !== siteId || p.reservationId !== reservationId || (asDate(p.reservedUntil)?.getTime() ?? 0) <= Date.now()) {
          throw Object.assign(new Error("A reserva do token expirou. Aplique o token novamente."), { status: 409 });
        }
        discountPercent = Math.max(1, Math.min(99, Number(p.discountPercent) || 50));
        discountMonths = Math.max(1, Math.min(120, Number(p.months) || 1));
        promoRef = db.collection("promoCodes").doc(promoCode);
      } else if (Number(site.subscription?.promoMonthsRemaining ?? 0) > 0) {
        discountPercent = Math.max(1, Math.min(99, Number(site.subscription?.promoDiscountPercent) || 0));
        discountMonths = Math.max(0, Number(site.subscription?.promoMonthsRemaining) || 0);
      }
      const expectedAmount = discountPercent ? amountFor(baseAmount, discountPercent) : baseAmount;
      const actualAmount = Number(pre.auto_recurring?.transaction_amount ?? 0);
      if (Math.abs(actualAmount - expectedAmount) > 0.01) throw Object.assign(new Error("O valor da assinatura não corresponde ao preço e ao token aplicados."), { status: 409 });
      const nextDate = pre.next_payment_date ? new Date(pre.next_payment_date) : addMonths(new Date(), 1);
      await db.runTransaction(async tx => {
        const freshSnap = await tx.get(siteRef);
        if (!freshSnap.exists) throw new Error("Site não encontrado.");
        const fresh = freshSnap.data()!;
        const billingSnap = await tx.get(billingRef);
        let promoData: any = null;
        const approvedPayments = await tx.get(db.collection("payments")
          .where("mpPreapprovalId", "==", preapprovalId));
        const approvedPaymentId = approvedPayments.docs.find(doc => doc.data().status === "approved")?.id ?? "";
        const effectivePreStatus = approvedPaymentId ? "authorized" : pre.status;
        if (promoRef) {
          const pSnap = await tx.get(promoRef);
          promoData = pSnap.data();
          const alreadyUsedByApprovedPayment = promoData?.status === "used" && !!approvedPaymentId;
          if (!pSnap.exists || (!alreadyUsedByApprovedPayment && (promoData?.status !== "reserved" || promoData.reservedByUid !== user.uid || promoData.reservedSiteId !== siteId || promoData.reservationId !== reservationId))) {
            throw new Error("O token foi reservado por outra tentativa ou não está mais disponível.");
          }
        }
        if (promoRef && promoData && approvedPaymentId && promoData.status === "reserved") {
          tx.update(promoRef, {
            status: "used", usedByUid: promoData.reservedByUid, usedByEmail: fresh.ownerEmail ?? user.email ?? "", usedByPhone: fresh.whatsapp ?? "",
            usedSiteId: siteId, usedSiteName: fresh.businessName || fresh.content?.brandName || "", usedAt: FieldValue.serverTimestamp(),
            usedPaymentId: approvedPaymentId, reservedByUid: FieldValue.delete(), reservedSiteId: FieldValue.delete(),
            reservationId: FieldValue.delete(), reservedAt: FieldValue.delete(), reservedUntil: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp(),
          });
        } else if (promoRef && promoData && promoData.status !== "used") {
          tx.update(promoRef, { reservedUntil: Timestamp.fromDate(new Date(Date.now() + 7 * 86400000)), updatedAt: FieldValue.serverTimestamp() });
        }
        const appliedPromoMonths = promoCode && effectivePreStatus === "authorized" ? Math.max(0, discountMonths - (approvedPaymentId ? 1 : 0)) : 0;
        tx.update(siteRef, {
          "subscription.mpPreapprovalId": preapprovalId,
          "subscription.status": effectivePreStatus,
          "subscription.autoRenew": effectivePreStatus === "authorized",
          "subscription.paymentMethod": "credit_card",
          "subscription.amount": expectedAmount,
          "subscription.baseAmount": baseAmount,
          "subscription.nextPaymentDate": Timestamp.fromDate(nextDate),
          "subscription.startedAt": fresh.subscription?.startedAt ?? Timestamp.now(),
          "subscription.promoDiscountPercent": appliedPromoMonths > 0 ? discountPercent : FieldValue.delete(),
          "subscription.promoMonthsRemaining": appliedPromoMonths > 0 ? appliedPromoMonths : FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        const payerEmail = String(input.email ?? pre.payer_email ?? user.email ?? "").trim().toLowerCase();
        const privatePatch: Record<string, unknown> = { payerEmail, ownerUid: user.uid, updatedAt: FieldValue.serverTimestamp() };
        if (promoCode && !approvedPaymentId) {
          privatePatch.pendingCardPromo = { code: promoCode, reservationId, discountPercent, months: discountMonths, preapprovalId, payerEmail };
        } else {
          privatePatch.pendingCardPromo = FieldValue.delete();
        }
        tx.set(billingRef, privatePatch, { merge: true });
        const eventId = `preapproval-${preapprovalId}`;
        tx.set(db.collection("payments").doc(eventId), {
          id: eventId, siteId, ownerUid: fresh.ownerUid ?? user.uid, ownerEmail: fresh.ownerEmail ?? user.email ?? "",
          clientName: fresh.ownerName ?? "", clientWhatsapp: fresh.whatsapp ?? "", siteName: fresh.businessName || fresh.content?.brandName || "",
          nicheSlug: fresh.nicheSlug ?? "", amount: expectedAmount, status: "pending",
          statusDetail: effectivePreStatus === "authorized" ? "authorized" : String(pre.status_detail ?? "pending"), method: "credit_card",
          mpPreapprovalId: preapprovalId, source: "checkout", date: Timestamp.now(), createdAt: FieldValue.serverTimestamp(), promoCode,
        }, { merge: true });
      });
      return response(res, 200, { status: pre.status, preapprovalId, amount: expectedAmount, nextPaymentDate: nextDate.toISOString() });
    }

    return response(res, 400, { message: "Ação inválida." });
  } catch (error: any) {
    const status = Number(error?.status) || 500;
    return response(res, status, { message: error?.message || "Não foi possível processar a solicitação." });
  }
}
