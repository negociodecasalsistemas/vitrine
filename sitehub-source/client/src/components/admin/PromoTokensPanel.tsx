import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Loader2, Plus, RefreshCw, TicketPercent, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { cancelPromoCode, generatePromoCodes, subscribePromoCodes, type PromoCode } from "@/lib/db";
import { brl, fmtDateTime, formatPhone } from "@/lib/format";
import { SectionCard, Field as EField } from "@/components/editor/fields";
import { WhatsAppAction } from "@/components/panel";
import { cn } from "@/lib/utils";

type Filter = "all" | "available" | "reserved" | "used" | "canceled";
const labels: Record<Filter, string> = { all: "Todos", available: "Disponíveis", reserved: "Em checkout", used: "Usados", canceled: "Anulados" };
const statusStyle: Record<PromoCode["status"], string> = {
  available: "bg-emerald-50 text-emerald-700",
  reserved: "bg-amber-50 text-amber-800",
  used: "bg-sky-50 text-sky-800",
  canceled: "bg-stone-100 text-stone-600",
};
const statusLabel: Record<PromoCode["status"], string> = { available: "Disponível", reserved: "Reservado", used: "Usado", canceled: "Anulado" };

export function PromoTokensPanel() {
  const { user } = useFirebaseAuth();
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [count, setCount] = useState("10");
  const [discount, setDiscount] = useState("50");
  const [months, setMonths] = useState("1");
  const [generating, setGenerating] = useState(false);
  const [busyCode, setBusyCode] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => subscribePromoCodes(setCodes, () => toast.error("Não foi possível carregar os tokens. Confira as regras do Firestore.")), []);

  const counts = useMemo(() => ({
    all: codes.length,
    available: codes.filter(c => c.status === "available").length,
    reserved: codes.filter(c => c.status === "reserved").length,
    used: codes.filter(c => c.status === "used").length,
    canceled: codes.filter(c => c.status === "canceled").length,
  }), [codes]);
  const visible = useMemo(() => codes.filter(c => filter === "all" || c.status === filter), [codes, filter]);

  const create = async () => {
    const amount = Math.floor(Number(count));
    const percent = Math.floor(Number(discount));
    const period = Math.floor(Number(months));
    if (!Number.isFinite(amount) || amount < 1 || amount > 450) return toast.error("Gere de 1 a 450 tokens por lote.");
    if (!Number.isFinite(percent) || percent < 1 || percent > 99) return toast.error("O desconto deve ficar entre 1% e 99%.");
    if (!Number.isFinite(period) || period < 1 || period > 120) return toast.error("A duração deve ficar entre 1 e 120 meses.");
    setGenerating(true);
    try {
      const created = await generatePromoCodes({ count: amount, discountPercent: percent, months: period, createdBy: user?.email ?? user?.uid ?? "admin" });
      await navigator.clipboard.writeText(created.join("\n")).catch(() => undefined);
      toast.success(`${created.length} token(s) gerado(s). A lista foi copiada quando permitido pelo navegador.`);
      setFilter("available");
    } catch (error) {
      toast.error((error as Error).message || "Não foi possível gerar os tokens.");
    } finally {
      setGenerating(false);
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(""), 1400);
      toast.success("Token copiado");
    } catch {
      toast.error("Não foi possível copiar automaticamente.");
    }
  };

  const revoke = async (code: string) => {
    if (!window.confirm(`Anular o token ${code}? Ele não poderá mais ser usado.`)) return;
    setBusyCode(code);
    try {
      await cancelPromoCode(code);
      toast.success("Token anulado");
    } catch (error) {
      toast.error((error as Error).message || "Não foi possível anular o token.");
    } finally {
      setBusyCode("");
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="grid content-start gap-5">
        <SectionCard title="Gerar tokens descartáveis" description="Cada token pode ser consumido por um único cliente. O desconto é aplicado antes do pagamento e vale pelo número de meses definido.">
          <div className="grid grid-cols-2 gap-3">
            <EField label="Quantidade neste lote" value={count} onChange={v => setCount(v.replace(/\D/g, ""))} hint="Até 450 por lote; gere outros quando quiser." />
            <EField label="Desconto (%)" value={discount} onChange={v => setDiscount(v.replace(/\D/g, ""))} hint="De 1% a 99%." />
            <EField label="Meses com desconto" value={months} onChange={v => setMonths(v.replace(/\D/g, ""))} hint="De 1 a 120 meses." />
          </div>
          <div className="rounded-2xl bg-paper p-4 text-[13px] leading-relaxed text-stone">
            Exemplo: <strong className="text-ink">{Math.max(1, Math.min(99, Number(discount) || 50))}% por {Math.max(1, Number(months) || 1)} mês(es)</strong>. Depois, a mensalidade volta ao preço normal de {brl(99)} ou ao valor vigente no painel.
          </div>
          <button onClick={() => void create()} disabled={generating} className="inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60">
            {generating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Gerar e copiar tokens
          </button>
        </SectionCard>

        <SectionCard title="Resumo" description="O painel mantém o histórico dos tokens usados e o contato associado ao pedido.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
            {(["all", "available", "reserved", "used"] as const).map(key => (
              <div key={key} className="rounded-2xl bg-paper p-3">
                <div className="text-[11px] uppercase tracking-wide text-stone">{labels[key]}</div>
                <div className="mt-1 font-display text-[28px] leading-none">{counts[key]}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Tokens e histórico" description="Tokens usados são permanentes no histórico. Tokens livres podem ser anulados; os reservados ficam protegidos enquanto há uma tentativa de pagamento ativa.">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {(Object.keys(labels) as Filter[]).map(key => (
            <button key={key} onClick={() => setFilter(key)} className={cn("shrink-0 rounded-full px-3.5 py-2 text-[12px] font-semibold", filter === key ? "bg-ink text-paper" : "bg-white text-stone ring-1 ring-ink/10")}>
              {labels[key]} <span className="opacity-65">{counts[key]}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 max-h-[680px] space-y-2 overflow-y-auto pr-1">
          {visible.length === 0 && <div className="rounded-2xl border border-dashed border-ink/15 p-8 text-center text-[13px] text-stone">Nenhum token nesta categoria ainda.</div>}
          {visible.map(code => (
            <article key={code.code} className="rounded-2xl border border-ink/10 bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-paper text-ink"><TicketPercent className="size-4" /></span>
                  <code className="truncate font-mono text-[14px] font-bold tracking-wide">{code.code}</code>
                  <button onClick={() => void copy(code.code)} aria-label="Copiar token" className="rounded-full p-1.5 text-stone hover:bg-paper hover:text-ink">
                    {copied === code.code ? <Check className="size-4 text-emerald-700" /> : <Copy className="size-4" />}
                  </button>
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-semibold", statusStyle[code.status])}>{statusLabel[code.status]}</span>
              </div>
              <div className="mt-2 text-[12.5px] text-stone">{code.discountPercent}% de desconto · {code.months} {code.months === 1 ? "mês" : "meses"} · criado {code.createdAt ? fmtDateTime(code.createdAt) : "agora"}</div>
              {code.status === "used" && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50/70 px-3 py-2 text-[12px]">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">{code.usedSiteName || "Cliente"}</div>
                    <div className="truncate text-stone">{code.usedByEmail || ""}{code.usedByPhone ? ` · ${formatPhone(code.usedByPhone)}` : ""}{code.usedAt ? ` · ${fmtDateTime(code.usedAt)}` : ""}</div>
                  </div>
                  {code.usedByPhone && <WhatsAppAction number={code.usedByPhone} message={`Olá${code.usedByEmail ? "!" : ""} Aqui é da Vitrion Sites. Estou entrando em contato sobre o token promocional ${code.code}.`} label="WhatsApp" className="px-3 py-1.5" />}
                </div>
              )}
              {code.status === "reserved" && code.reservedUntil && <div className="mt-1 text-[11.5px] text-amber-800">Reserva até {fmtDateTime(code.reservedUntil)}.</div>}
              {(code.status === "available" || (code.status === "reserved" && !!code.reservedUntil && code.reservedUntil.getTime() + 30 * 60 * 1000 <= Date.now())) && (
                <button onClick={() => void revoke(code.code)} disabled={busyCode === code.code} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-red-600/15 px-3 py-1.5 text-[11.5px] font-semibold text-red-700 disabled:opacity-50">
                  {busyCode === code.code ? <RefreshCw className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Anular token
                </button>
              )}
            </article>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
