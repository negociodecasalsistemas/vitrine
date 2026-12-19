import { useState } from "react";
import { ArrowRight, BadgeCheck, CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Niche, PaletteId } from "@/data/types";
import { paletteById } from "@/data/palettes";
import PalettePicker from "./PalettePicker";
import { getSettings, whatsappLink } from "@/config";
import { WhatsAppIcon } from "./demo/DemoSite";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { goLogin } from "@/lib/login";
import { sitePath } from "@/lib/siteRoutes";

export default function BuyDialog({
  niche,
  color,
  onColor,
  open,
  onOpenChange,
}: {
  niche: Niche;
  color: PaletteId;
  onColor: (c: PaletteId) => void;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [, navigate] = useLocation();
  const settings = getSettings();
  const pal = paletteById(color);
  const { user, loading: authLoading } = useAuth();
  const [phone, setPhone] = useState("");
  const utils = trpc.useUtils();
  const create = trpc.sites.create.useMutation();

  const returnPath = `${sitePath(niche.slug)}?cor=${color}&comprar=1`;

  const goToLogin = () => goLogin(returnPath);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return goToLogin();
    if (phone.replace(/\D/g, "").length < 10) return toast.error("Informe um WhatsApp válido com DDD");
    try {
      const { id } = await create.mutateAsync({
        nicheSlug: niche.slug,
        palette: color,
        whatsapp: phone.replace(/\D/g, ""),
      });
      await utils.sites.mine.invalidate();
      if (settings.paymentLink) {
        const u = settings.paymentLink;
        const q = `pedido=${id}&modelo=${encodeURIComponent(niche.slug)}&cor=${encodeURIComponent(color)}&whatsapp=${encodeURIComponent(phone.replace(/\D/g, ""))}`;
        window.open(u.includes("?") ? `${u}&${q}` : `${u}?${q}`, "_blank", "noopener");
      }
      onOpenChange(false);
      navigate(`/pedido/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível concluir agora. Tente novamente.");
    }
  };

  const waMsg = `Olá! Quero comprar o site ${niche.name} (modelo: ${niche.shortName}) na cor ${pal.label}.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[28px] border-0 bg-paper p-0 sm:max-w-[560px]">
        <div className="p-7 sm:p-8">
          <DialogTitle className="font-display text-[34px] font-normal leading-none">Levar este site para o seu negócio</DialogTitle>
          <DialogDescription className="mt-3 text-[15px] text-stone">
            Modelo <strong className="text-ink">{niche.name}</strong>. Você escolhe a cor agora, recebe o site pronto no seu link exclusivo.
          </DialogDescription>

          <div className="mt-7 rounded-3xl border border-ink/10 bg-white p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-stone">Cor selecionada</div>
                <div className="mt-1 text-[17px] font-semibold">{pal.label}</div>
              </div>
              <span className="size-10 rounded-full ring-1 ring-black/10" style={{ background: pal.swatch }} />
            </div>
            <div className="mt-4">
              <PalettePicker value={color} onChange={onColor} />
            </div>
          </div>

          <form onSubmit={submit} className="mt-6 grid gap-3">
            {user ? (
              <div className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3.5">
                <span className="grid size-10 place-items-center rounded-full bg-lime text-[14px] font-bold text-ink">
                  {(user.name || user.email || "U").slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold">{user.name || user.email}</span>
                  <span className="block text-[12.5px] text-stone">Conta conectada · seu site fica salvo nela</span>
                </span>
                <BadgeCheck className="size-5 text-emerald-600" />
              </div>
            ) : (
              <div className="rounded-2xl border border-ink/10 bg-white p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper">
                    <ShieldCheck className="size-5" />
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold">Entre para continuar a compra</div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-stone">
                      Sua compra e o seu site ficam vinculados à sua conta. Assim você nunca perde o acesso nem o link.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <label className="grid gap-1.5">
              <span className="text-[13px] font-medium text-stone">WhatsApp do seu negócio (vai nos botões do site)</span>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="(11) 99999-9999"
                className="h-12 rounded-2xl border border-ink/10 bg-white px-4 text-[15px] outline-none transition focus:border-ink"
              />
            </label>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-paper">
              <span className="text-[14px] opacity-70">Site pronto + link exclusivo + painel</span>
              <span className="font-display text-[28px]">{settings.price}</span>
            </div>

            {user ? (
              <button
                type="submit"
                disabled={create.isPending}
                className="mt-1 inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-lime px-6 py-4 text-[15.5px] font-semibold text-ink transition hover:brightness-95 disabled:opacity-70"
              >
                {create.isPending ? <Loader2 className="size-5 animate-spin" /> : <CreditCard className="size-5" />}
                Ir para o pagamento
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={goToLogin}
                className="mt-1 inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl bg-ink px-6 py-4 text-[15.5px] font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-70"
              >
                <GoogleMark />
                Entrar e ir para o pagamento
                <ArrowRight className="size-4" />
              </button>
            )}
            <a
              href={whatsappLink(waMsg)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-ink/15 px-6 py-3.5 text-[14.5px] font-semibold transition hover:bg-white"
            >
              <WhatsAppIcon className="size-4 text-[#25D366]" />
              Prefiro comprar pelo WhatsApp
            </a>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-[12.5px] text-stone">
              <Lock className="size-3.5" /> Pagamento seguro. Edite seu site quando quiser.
            </p>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
