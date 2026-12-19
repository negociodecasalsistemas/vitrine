import { startLogin } from "@/const";

const KEY = "vitrine:returnTo";

/** Inicia o login e volta para o caminho informado depois de autenticar. */
export function goLogin(returnTo?: string) {
  try {
    if (returnTo) sessionStorage.setItem(KEY, returnTo);
  } catch {}
  startLogin();
}

/** Consome o caminho salvo antes do login (se houver). */
export function takeReturnTo(): string | null {
  try {
    const to = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return to && to.startsWith("/") ? to : null;
  } catch {
    return null;
  }
}

export function loginMessage() {
  return `Entre na sua conta para comprar e gerenciar seu site com segurança.`;
}
