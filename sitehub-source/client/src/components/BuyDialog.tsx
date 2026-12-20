import { useState } from "react";
import { ArrowRight, BadgeCheck, CalendarClock, CreditCard, Loader2, Lock, ShieldCheck, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Niche, PaletteId } from "@/data/types";
import { paletteById } from "@/data/palettes";
import PalettePicker from "./PalettePicker";
import { WhatsAppIcon } from "./demo/DemoSite";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import { createDraftSite } from "@/lib/db";
import { formatPhone, onlyDigits, whatsappLink } from "@/lib/format";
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
  const pal = paletteById(color);
  const { user, loading: authLoading } = useFirebaseAuth();
  const { config, priceLabel } = usePublicConfig();
  const [phone, setPhone] = useState("");
  const [creating, setCreating] = useState(false);

  const loginUrl = `/meu-negocio?voltar=${encodeURIComponent(`${sitePath(niche.slug)}?cor=${color}&comprar=1`)}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate(loginUrl);
    const digits = onlyDigits(phone);
    if (digits.length < 10) return toast.error("Informe um WhatsApp válido com DDD");
    setCreating(true);
    try {
      const id = await createDraftSite({ user, nicheSlug: niche.slug, palette: color, whatsapp: digits });
      onOpenChange(false);
      navigate(`/pagamento/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível criar seu pedido agora. Tente novamente.");
    } finally {
      setCreating(false);
    }
  };

  const waMsg = `Olá! Quero o site de ${niche.name.toLowerCase()} na cor ${pal.label} por ${priceLabel}/mês.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[28px] border-0 bg-paper p-0 sm:max-w-[560px]">
        <div className="min-w-0 p-6 sm:p-8">
          <DialogTitle className="font-display text-[32px] font-normal leading-none sm:text-[34px]">Levar este site para o seu negócio</DialogTitle>
          <DialogDescription className="mt-3 text-[14.5px] text-stone">
            Modelo <strong className="text-ink">{niche.name}</strong>. Você escolhe a cor, assina com o cartão e o site entra no ar na hora.
          </DialogDescription>

          <div className="mt-6 min-w-0 rounded-3xl border border-ink/10 bg-white p-5">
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

          <form onSubmit={submit} className="mt-5 grid min-w-0 gap-3 [&>*]:min-w-0">
            {user ? (
              <div className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3.5">
                <span className="grid size-10 place-items-center rounded-full bg-lime text-[14px] font-bold text-ink">
                  {(user.displayName || user.email || "U").slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold">{user.displayName || user.email}</span>
                  <span className="block text-[12.5px] text-stone">Conta conectada · seu site fica salvo nela</span>
                </span>
                <BadgeCheck className="size-5 text-emerald-600" />
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper">
                  <ShieldCheck className="size-5" />
                </span>
                <div>
                  <div className="text-[15px] font-semibold">Entre para continuar a compra</div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-stone">
                    Seu site e o seu acesso ficam vinculados à sua conta. Assim você nunca perde o link nem os dados.
                  </p>
                </div>
              </div>
            )}

            <label className="grid gap-1.5">
              <span className="text-[13px] font-medium text-stone">WhatsApp do seu negócio (vai nos botões do site)</span>
              <input
                value={phone}
                onChange={e => setPhone(formatPhone(e.target.value))}
                inputMode="tel"
                placeholder="(11) 99999-9999"
                className="field"
              />
            </label>

            <div className="mt-2 rounded-2xl bg-ink px-5 py-4 text-paper">
              <div className="flex items-end justify-between gap-3">
                <span className="text-[13.5px] opacity-70">Site no ar + painel + edição ilimitada</span>
                <span className="whitespace-nowrap font-display text-[30px] leading-none">
                  {priceLabel}
                  <span className="ml-1 font-sans text-[13px] opacity-70">/mês</span>
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[12.5px] opacity-75">
                <CalendarClock className="size-4 shrink-0" /> Cobrança automática no cartão. Cancele quando quiser.
              </div>
            </div>

            {!user ? (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => navigate(loginUrl)}
                className="mt-1 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-ink px-6 py-4 text-[15.5px] font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-70"
              >
                Entrar e continuar <ArrowRight className="size-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={creating || !config.checkoutEnabled}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-lime px-6 py-4 text-[15.5px] font-semibold text-ink transition hover:brightness-95 disabled:opacity-70"
              >
                {creating ? <Loader2 className="size-5 animate-spin" /> : <CreditCard className="size-5" />}
                {config.checkoutEnabled ? "Ir para o pagamento" : "Pagamentos em manutenção"}
                <ArrowRight className="size-4" />
              </button>
            )}
            {!config.checkoutEnabled && user && (
              <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-amber-700">
                <XCircle className="size-3.5" /> Novas assinaturas pausadas no momento. Fale com a gente no WhatsApp.
              </p>
            )}
            <a
              href={whatsappLink(config.supportWhatsapp, waMsg)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-ink/15 px-6 py-3.5 text-[14.5px] font-semibold transition hover:bg-white"
            >
              <WhatsAppIcon className="size-4 text-[#25D366]" />
              Prefiro comprar pelo WhatsApp
            </a>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-[12.5px] text-stone">
              <Lock className="size-3.5" /> Pagamento seguro pelo Mercado Pago. Edite seu site quando quiser.
            </p>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
