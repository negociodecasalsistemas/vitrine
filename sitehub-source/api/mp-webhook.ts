import { parseBody, response, verifyAndHandleWebhook } from "../server/payments-admin";

export default async function handler(req: any, res: any) {
  if (req.method === "GET") return response(res, 200, { ok: true, service: "Vitrion payment webhook" });
  if (req.method !== "POST") return response(res, 405, { message: "Método não permitido." });
  try {
    await verifyAndHandleWebhook(req, parseBody(req.body));
    return response(res, 200, { received: true });
  } catch (error: any) {
    const status = Number(error?.status) || 500;
    return response(res, status, { message: status === 401 ? "Assinatura inválida." : "Notificação recebida; não foi possível processar." });
  }
}
