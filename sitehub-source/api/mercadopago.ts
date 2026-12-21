import { getAdminDb, requireUser, response } from "../server/payments-admin";

const MP_API = "https://api.mercadopago.com";
const PRIMARY_ADMIN_EMAIL = "excellentservices.excel@gmail.com";

type RequestLike = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};

function header(req: RequestLike, name: string) {
  const entry = Object.entries(req.headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
  return Array.isArray(entry) ? entry[0] : entry ?? "";
}

function parseBody(body: unknown): Record<string, unknown> {
  if (typeof body === "string") {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return body && typeof body === "object" ? body as Record<string, unknown> : {};
}

async function requireAdmin(req: RequestLike) {
  const user = await requireUser(req);
  const email = String(user.email ?? "").trim().toLowerCase();
  if (email === PRIMARY_ADMIN_EMAIL) return user;

  const adminDoc = await getAdminDb().collection("admins").doc(user.uid).get();
  if (!adminDoc.exists) {
    throw Object.assign(new Error("Acesso restrito ao administrador."), { status: 403 });
  }
  return user;
}

function normalizePath(value: unknown) {
  const path = String(value ?? "").trim();
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    throw Object.assign(new Error("Rota do Mercado Pago inválida."), { status: 400 });
  }
  const url = new URL(path, MP_API);
  if (url.origin !== MP_API) {
    throw Object.assign(new Error("Rota do Mercado Pago inválida."), { status: 400 });
  }
  return `${url.pathname}${url.search}`;
}

function normalizeMethod(value: unknown) {
  const method = String(value ?? "GET").toUpperCase();
  if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    throw Object.assign(new Error("Método do Mercado Pago inválido."), { status: 400 });
  }
  return method;
}

export default async function handler(req: RequestLike & { query?: Record<string, unknown> }, res: any) {
  if (req.method !== "POST") return response(res, 405, { message: "Método não permitido." });

  try {
    await requireAdmin(req);
    const input = parseBody(req.body);
    const accessToken = String(input.accessToken ?? "").trim();
    if (!accessToken) throw Object.assign(new Error("Access Token não informado."), { status: 400 });

    const path = normalizePath(input.path);
    const method = normalizeMethod(input.method);
    const upstreamBody = input.body;
    const hasBody = upstreamBody !== null && upstreamBody !== undefined && method !== "GET" && method !== "DELETE";

    const upstream = await fetch(`${MP_API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      ...(hasBody ? { body: typeof upstreamBody === "string" ? upstreamBody : JSON.stringify(upstreamBody) } : {}),
    });

    const text = await upstream.text();
    let data: unknown = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text || `Mercado Pago respondeu ${upstream.status}.` };
    }

    if (!upstream.ok) {
      const errorData = data as Record<string, unknown>;
      const message = String(errorData.message ?? errorData.error ?? `Mercado Pago respondeu ${upstream.status}.`);
      return response(res, upstream.status, { message, error: errorData.error, cause: errorData.cause });
    }

    return response(res, 200, data);
  } catch (error: any) {
    const status = Number(error?.status) || 500;
    console.error("Mercado Pago proxy error:", error);
    return response(res, status, { message: status >= 500 ? "Não foi possível conectar ao Mercado Pago." : String(error?.message || "Solicitação inválida.") });
  }
}
