const MP_API = "https://api.mercadopago.com";
const FIREBASE_API_KEY = "AIzaSyAvX7WuwC8_Yvl4Bn_-GNSnG_4zPjtbP3g";
const PROJECT_ID = "meusitevitrine";
const PRIMARY_ADMIN = "excellentservices.excel@gmail.com";

function response(res: any, status: number, body: unknown) {
  res.status(status).setHeader("Cache-Control", "no-store");
  return res.status(status).json(body);
}

function parseBody(body: unknown): Record<string, any> {
  if (typeof body === "string") {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return body && typeof body === "object" ? body as Record<string, any> : {};
}

function allowedMpPath(path: string, method: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  const url = new URL(path, MP_API);
  if (url.origin !== MP_API) return false;
  if (method === "GET" && url.pathname === "/users/me") return true;
  if (url.pathname.startsWith("/preapproval/") && /^\/preapproval\/[A-Za-z0-9_-]+$/.test(url.pathname)) {
    return method === "GET" || method === "PUT";
  }
  if (method === "GET" && /^\/authorized_payments\/[A-Za-z0-9_-]+(?:\/payments)?$/.test(url.pathname)) return true;
  if (method === "GET" && url.pathname === "/v1/payments/search") return true;
  if (method === "GET" && /^\/v1\/payments\/[0-9]+$/.test(url.pathname)) return true;
  return false;
}

async function verifyAdmin(idToken: string) {
  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!lookup.ok) return { authenticated: false, admin: false };
  const data = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
  const user = data.users?.[0];
  if (!user?.localId || !user.email) return { authenticated: false, admin: false };
  if (user.email.toLowerCase() === PRIMARY_ADMIN) return { authenticated: true, admin: true };

  // Administradores extras cadastrados no painel também podem usar a integração.
  const adminDoc = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/admins/${encodeURIComponent(user.localId)}`,
    { headers: { Authorization: `Bearer ${idToken}` } },
  ).catch(() => null);
  return { authenticated: true, admin: !!adminDoc?.ok };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return response(res, 405, { message: "Método não permitido." });

  const idToken = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!idToken) return response(res, 401, { message: "Entre novamente com sua conta de administrador." });
  const auth = await verifyAdmin(idToken).catch(() => ({ authenticated: false, admin: false }));
  if (!auth.authenticated) return response(res, 401, { message: "Sessão Firebase inválida ou expirada." });
  if (!auth.admin) return response(res, 403, { message: "Acesso restrito ao painel administrador Vitrion." });

  const input = parseBody(req.body);
  const accessToken = typeof input.accessToken === "string" ? input.accessToken.trim() : "";
  const path = typeof input.path === "string" ? input.path : "";
  const method = typeof input.method === "string" ? input.method.toUpperCase() : "GET";
  if (!accessToken) return response(res, 400, { message: "Access Token não informado." });
  if (!allowedMpPath(path, method)) return response(res, 400, { message: "Recurso do Mercado Pago não permitido." });

  let requestBody: string | undefined;
  if (input.body != null && method !== "GET") {
    requestBody = typeof input.body === "string" ? input.body : JSON.stringify(input.body);
  }

  try {
    const upstream = await fetch(new URL(path, MP_API), {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(requestBody ? { "Content-Type": "application/json" } : {}),
      },
      ...(requestBody ? { body: requestBody } : {}),
    });
    const text = await upstream.text();
    let data: unknown = text;
    try { data = text ? JSON.parse(text) : {}; } catch {}
    return response(res, upstream.status, data);
  } catch {
    return response(res, 502, { message: "Não foi possível alcançar o Mercado Pago a partir da função Vercel." });
  }
}
