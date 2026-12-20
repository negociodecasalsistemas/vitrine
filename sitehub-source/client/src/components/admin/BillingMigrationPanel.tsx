import { useState } from "react";
import { Database, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { SectionCard } from "@/components/editor/fields";

export function BillingMigrationPanel() {
  const { user } = useFirebaseAuth();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ scanned: number; migrated: number; failed: number } | null>(null);

  const migrate = async () => {
    if (!user) return toast.error("Entre na conta administradora para continuar.");
    if (!window.confirm("Migrar os dados antigos de cobrança dos sites para a coleção privada do servidor? Os clientes não poderão mais ler esses dados; conteúdo e assinaturas permanecem. Esta ação pode ser executada novamente com segurança.")) return;
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/admin-migrate-billing", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(String(data.message || "Falha ao migrar os dados."));
      const summary = { scanned: Number(data.scanned || 0), migrated: Number(data.migrated || 0), failed: Number(data.failed || 0) };
      setResult(summary);
      if (summary.failed) toast.error(`${summary.migrated} site(s) migrados; ${summary.failed} precisam de nova tentativa.`);
      else toast.success(summary.migrated ? `${summary.migrated} site(s) migrados com segurança.` : "Nenhum dado antigo de cobrança encontrado.");
    } catch (error) {
      toast.error((error as Error).message || "Não foi possível migrar os dados.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard title="Privacidade e migração" description="Transfere dados antigos de cobrança para a coleção privada, sem alterar textos, imagens ou status dos sites.">
      <div className="rounded-2xl bg-sky-50 p-4 text-[12.5px] leading-relaxed text-sky-950 ring-1 ring-sky-700/10">
        <div className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4" /> Ação administrativa segura e repetível</div>
        <p className="mt-1.5">Use uma vez depois de publicar as novas regras. Isso evita que dados legados como QR Pix, e-mail ou dados do cartão fiquem no documento público do site.</p>
      </div>
      <button onClick={() => void migrate()} disabled={busy} className="inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Database className="size-4" />} {busy ? "Migrando sites..." : "Migrar dados antigos"}
      </button>
      {result && <p className="text-[12px] text-stone">Verificados: {result.scanned} · Migrados: {result.migrated} · Com falha: {result.failed}</p>}
    </SectionCard>
  );
}
