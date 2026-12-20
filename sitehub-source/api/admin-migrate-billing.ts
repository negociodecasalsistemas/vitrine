import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, requireUser, response } from "../server/payments-admin";

const LEGACY_KEYS = ["pendingPix", "payerEmail", "payerName", "payerCpf", "cardLast4", "cardBrand"];

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return response(res, 405, { message: "Método não permitido." });
  try {
    const user = await requireUser(req);
    const db = getAdminDb();
    const isPrimaryAdmin = user.email_verified === true && String(user.email ?? "").toLowerCase() === "excellentservices.excel@gmail.com";
    const adminSnap = isPrimaryAdmin ? null : await db.collection("admins").doc(user.uid).get();
    if (!isPrimaryAdmin && !adminSnap?.exists) throw Object.assign(new Error("Acesso restrito ao painel administrador Vitrion."), { status: 403 });

    const sites = await db.collection("sites").get();
    let migrated = 0;
    let failed = 0;
    const candidates = sites.docs.filter(doc => {
      const subscription = doc.data().subscription ?? {};
      return LEGACY_KEYS.some(key => subscription[key] !== undefined);
    });

    for (let offset = 0; offset < candidates.length; offset += 15) {
      const group = candidates.slice(offset, offset + 15);
      const results = await Promise.allSettled(group.map(doc => db.runTransaction(async tx => {
        const siteRef = doc.ref;
        const billingRef = db.collection("privateBilling").doc(doc.id);
        const [siteSnap, billingSnap] = await Promise.all([tx.get(siteRef), tx.get(billingRef)]);
        if (!siteSnap.exists) return false;
        const site = siteSnap.data() ?? {};
        const subscription = site.subscription ?? {};
        const existingBilling = billingSnap.data() ?? {};
        const legacy: Record<string, unknown> = {};
        const removeFromSite: Record<string, unknown> = {};
        for (const key of LEGACY_KEYS) {
          if (subscription[key] !== undefined) {
            if (existingBilling[key] === undefined) legacy[key] = subscription[key];
            removeFromSite[`subscription.${key}`] = FieldValue.delete();
          }
        }
        if (!Object.keys(removeFromSite).length) return false;
        tx.set(billingRef, {
          ...legacy,
          ownerUid: existingBilling.ownerUid ?? site.ownerUid ?? "",
          ownerEmail: existingBilling.ownerEmail ?? site.ownerEmail ?? "",
          migratedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
        tx.update(siteRef, { ...removeFromSite, updatedAt: FieldValue.serverTimestamp() });
        return true;
      })));
      for (const result of results) {
        if (result.status === "fulfilled") {
          if (result.value) migrated += 1;
        } else {
          failed += 1;
        }
      }
    }

    return response(res, 200, { scanned: sites.size, candidates: candidates.length, migrated, failed });
  } catch (error: any) {
    const status = Number(error?.status) || 500;
    return response(res, status, { message: error?.message || "Não foi possível migrar os dados antigos." });
  }
}
