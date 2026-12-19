import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_SETTINGS, getSettings, resetSettings, saveSettings, type SiteSettings } from "@/config";
import { Wordmark } from "@/components/Brand";

const FIELDS: { key: keyof SiteSettings; label: string; hint: string; placeholder: string }[] = [
  { key: "brandName", label: "Nome da sua marca", hint: "Aparece no topo da vitrine.", placeholder: "vitrine" },
  { key: "whatsappNumber", label: "WhatsApp de vendas", hint: "Com DDI e DDD, só números. Ex.: 5511987654321", placeholder: "5511999999999" },
  { key: "price", label: "Preço exibido", hint: "Texto livre exibido nos botões de compra.", placeholder: "R$ 1.497" },
  { key: "paymentLink", label: "Link de pagamento", hint: "Checkout usado em “Ir para o pagamento”. O modelo e a cor vão como parâmetros da URL.", placeholder: "https://pagamento.seudominio.com/checkout" },
  { key: "deliveryLinkTemplate", label: "Modelo do link exclusivo", hint: "Use {slug} (tipo de site) e {cor}. Ex.: https://cliente.seudominio.com/{slug}", placeholder: "https://cliente.seudominio.com/{slug}" },
];

export default function Config() {
  const [s, setS] = useState<SiteSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    setS(getSettings());
    document.title = "Configurações";
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-5">
          <Wordmark />
          <Link href="/" className="inline-flex items-center gap-2 text-[14px] text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Voltar
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[900px] px-5 py-14">
        <h1 className="font-display text-[52px] leading-none">Configurações</h1>
        <p className="mt-4 max-w-xl text-[16px] text-stone">
          Ajuste seus links e contatos. Os valores ficam salvos neste navegador e podem ser fixados em definitivo no arquivo <code className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-[13px]">client/src/config.ts</code>.
        </p>
        <div className="mt-10 grid gap-4">
          {FIELDS.map(f => (
            <label key={f.key} className="grid gap-1.5 rounded-3xl border border-ink/10 bg-white p-5">
              <span className="text-[15px] font-semibold">{f.label}</span>
              <span className="text-[13px] text-stone">{f.hint}</span>
              <input
                value={s[f.key]}
                placeholder={f.placeholder}
                onChange={e => setS(prev => ({ ...prev, [f.key]: e.target.value }))}
                className="mt-2 h-12 rounded-2xl border border-ink/10 bg-paper px-4 font-mono text-[14px] outline-none focus:border-ink"
              />
            </label>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={() => {
              saveSettings(s);
              toast.success("Configurações salvas");
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[14.5px] font-semibold text-paper"
          >
            <Save className="size-4" /> Salvar
          </button>
          <button
            onClick={() => {
              resetSettings();
              setS(DEFAULT_SETTINGS);
              toast("Valores padrão restaurados");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-6 py-3.5 text-[14.5px] font-semibold"
          >
            <RotateCcw className="size-4" /> Restaurar padrão
          </button>
        </div>
      </main>
    </div>
  );
}
