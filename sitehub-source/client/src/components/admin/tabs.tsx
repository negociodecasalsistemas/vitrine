import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  AlertTriangle,
  BadgeDollarSign,
  Check,
  CheckCheck,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  PlugZap,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminData, useAdminMetrics } from "./AdminData";
import {
  addAdmin,
  computeStatus,
  listAdmins,
  removeAdmin,
  saveMpCredentials,
  savePublicConfig,
  updatePayment,
  type PaymentEvent,
  type Site,
} from "@/lib/db";
import { testConnection } from "@/lib/mercadopago";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { brl, daysUntil, fmtDate, fmtDateTime, formatPhone, mpDetailLabel } from "@/lib/format";
import { SectionCard, ToggleRow, Field as EField } from "@/components/editor/fields";
import { StatCard, StatusPill, WhatsAppAction } from "@/components/panel";
import { BillingMigrationPanel } from "@/components/admin/BillingMigrationPanel";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Visão geral                                                         */
/* ------------------------------------------------------------------ */

export function OverviewPanel() {
  const { sites, payments, sync } = useAdminData();
  const m = useAdminMetrics();

  const alerts = useMemo(() => {
    const list = sites ?? [];
    const rejected = payments.filter(p => p.status === "rejected" && !p.resolved);
    const expired = list.filter(s => ["expired", "unpaid"].includes(computeStatus(s)));
    const expiring = list.filter(s => {
      const st = computeStatus(s);
      const d = daysUntil(s.subscription?.nextPaymentDate);
      return st === "expiring" && d !== null && d <= 3;
    });
    const cancelReq = list.filter(s => s.subscription?.cancelRequestedAt && s.status === "active");
    const noPay = list.filter(s => {
      const st = computeStatus(s);
      return (st === "pending" || st === "canceled") && !s.subscription?.nextPaymentDate && !!s.createdAt;
    });
    return { rejected, expired, expiring, cancelReq, noPay };
  }, [sites, payments]);

  const totalAlerts = alerts.rejected.length + alerts.expired.length + alerts.expiring.length + alerts.cancelReq.length + alerts.noPay.length;

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Sites no ar" value={m.live.length} hint={`${m.sites.length} no total`} tone="good" />
        <StatCard label="Receita mensal prevista" value={brl(m.mrr)} hint="Soma das mensalidades ativas" />
        <StatCard label="Recebido neste mês" value={brl(m.revenueMonth)} hint={`${m.revenueMonthCount} pagamento(s) aprovado(s)`} />
        <StatCard label="Precisam de ação" value={totalAlerts} hint={totalAlerts ? "Veja os alertas abaixo" : "Tudo em dia"} tone={totalAlerts ? "bad" : "default"} />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-stone">
        <span>
          Novos sites no mês: <strong className="text-ink">{m.newClients}</strong>
        </span>
        <span>
          Faturamento total aprovado: <strong className="text-ink">{brl(m.approvedTotal)}</strong>
        </span>
        <span>
          Última sincronização MP: <strong className="text-ink">{sync.lastResult ? fmtDateTime(sync.lastResult.at) : "—"}</strong>
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <AlertGroup
          icon={AlertTriangle}
          tone="red"
          title="Pagamentos recusados"
          hint="Avise o cliente e ajude a atualizar o cartão."
          items={alerts.rejected.slice(0, 8).map(p => ({
            id: p.id,
            title: p.clientName || p.siteName || p.ownerEmail || "Cliente",
            sub: `${fmtDate(p.date)} · ${brl(p.amount)} · ${mpDetailLabel(p.statusDetail) || "cartão recusado"}`,
            whatsapp: p.clientWhatsapp,
            message: `Olá${p.clientName ? ` ${p.clientName.split(" ")[0]}` : ""}! Aqui é da Vitrion Sites. Vimos que houve um problema com o pagamento do site "${p.siteName}" (${mpDetailLabel(p.statusDetail) || "cartão recusado"}). Posso te ajudar a atualizar o cartão e deixar seu site no ar?`,
            action: (
              <button
                onClick={async () => {
                  await updatePayment(p.id, { resolved: true, resolvedAt: new Date() });
                  toast.success("Marcado como resolvido");
                }}
                className="rounded-full border border-ink/15 px-3 py-1.5 text-[12px] font-semibold"
              >
                Resolvido
              </button>
            ),
          }))}
        />
        <AlertGroup
          icon={Clock}
          tone="amber"
          title="Sites fora do ar por vencimento"
          hint="Ofereça reativação: os dados do cliente continuam salvos."
          items={alerts.expired.slice(0, 8).map(s => siteAlert(s, `Olá! Aqui é da Vitrion Sites. O site "${siteName(s)}" saiu do ar porque a mensalidade de ${fmtDate(s.subscription?.nextPaymentDate)} não foi paga. Seus textos e fotos estão salvos: posso te ajudar a reativar agora?`))}
        />
        <AlertGroup
          icon={Clock}
          tone="amber"
          title="Vencendo nos próximos 3 dias"
          hint="Mensagem preventiva evita cancelamentos."
          items={alerts.expiring.slice(0, 8).map(s => siteAlert(s, `Olá! Aqui é da Vitrion Sites. Lembrete: a próxima cobrança do site "${siteName(s)}" é em ${fmtDate(s.subscription?.nextPaymentDate)}. Qualquer dúvida é só chamar!`))}
        />
        <AlertGroup
          icon={Wallet}
          tone="zinc"
          title="Pedidos de cancelamento"
          hint="Converse antes do vencimento para entender o motivo."
          items={alerts.cancelReq.slice(0, 8).map(s => siteAlert(s, `Olá! Aqui é da Vitrion Sites. Recebemos o pedido de cancelamento do site "${siteName(s)}", que segue no ar até ${fmtDate(s.subscription?.nextPaymentDate)}. Posso saber o que motivou? Quero muito que continue com você.`))}
        />
        <AlertGroup
          icon={Users}
          tone="zinc"
          title="Clientes que ainda não pagaram"
          hint="Pedidos aparecem assim que o cliente começa — sem esperar 24 horas."
          items={alerts.noPay.slice(0, 8).map(s => siteAlert(s, `Olá! Aqui é da Vitrion Sites. Vi que você começou o site "${siteName(s)}" mas o pagamento ainda não foi concluído. Posso te ajudar a finalizar?`))}
        />
      </div>

      <section className="panel-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">Últimos pagamentos</h3>
        </div>
        {payments.length === 0 ? (
          <p className="mt-3 text-[13.5px] text-stone">Nenhum pagamento registrado ainda. Configure o Mercado Pago para começar a receber.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/5">
            {payments.slice(0, 6).map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.siteName || p.ownerEmail}</div>
                  <div className="text-[12px] text-stone">{fmtDateTime(p.date)}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold">{brl(p.amount)}</span>
                  <PaymentTag status={p.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const siteName = (s: Site) => s.content?.brandName || s.businessName || s.ownerEmail || "cliente";
function siteAlert(s: Site, message: string) {
  return {
    id: s.id,
    title: siteName(s),
    sub: `${s.ownerEmail} · ${s.subscription?.nextPaymentDate ? fmtDate(s.subscription.nextPaymentDate) : "sem data"}`,
    whatsapp: s.whatsapp,
    message,
    action: (
      <Link href={`/painel/${s.id}`} className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-[12px] font-semibold">
        <Pencil className="size-3" /> Editar
      </Link>
    ),
  };
}

function AlertGroup({
  icon: Icon,
  tone,
  title,
  hint,
  items,
}: {
  icon: typeof Clock;
  tone: "red" | "amber" | "zinc";
  title: string;
  hint: string;
  items: { id: string; title: string; sub: string; whatsapp: string; message: string; action?: React.ReactNode }[];
}) {
  const styles = { red: "bg-red-50 text-red-800", amber: "bg-amber-50 text-amber-900", zinc: "bg-white text-ink" }[tone];
  return (
    <section className="rounded-[22px] border border-ink/10 bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", styles)}>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold">{title}</h3>
            <span className="rounded-full bg-paper px-2 py-0.5 text-[11.5px] font-semibold">{items.length}</span>
          </div>
          <p className="mt-0.5 text-[12px] text-stone">{hint}</p>
        </div>
      </div>
      {items.length > 0 && (
        <ul className="mt-3 divide-y divide-ink/5">
          {items.map(it => (
            <li key={it.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-medium">{it.title}</div>
                <div className="truncate text-[12px] text-stone">{it.sub}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {it.action}
                <WhatsAppAction number={it.whatsapp} message={it.message} label="WhatsApp" className="px-3 py-1.5" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PaymentTag({ status }: { status: PaymentEvent["status"] }) {
  const map = {
    approved: ["Aprovado", "bg-emerald-50 text-emerald-700"],
    rejected: ["Recusado", "bg-red-50 text-red-700"],
    pending: ["Pendente", "bg-amber-50 text-amber-700"],
    refunded: ["Reembolsado", "bg-stone-100 text-stone-700"],
    canceled: ["Cancelado", "bg-stone-100 text-stone-700"],
  }[status];
  return <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", map[1])}>{map[0]}</span>;
}

/* ------------------------------------------------------------------ */
/* Pagamentos                                                          */
/* ------------------------------------------------------------------ */

export function PaymentsPanel() {
  const { payments, sync } = useAdminData();
  const [filter, setFilter] = useState<"all" | PaymentEvent["status"]>("all");
  const list = payments.filter(p => filter === "all" || p.status === filter);
  const totals = {
    approved: payments.filter(p => p.status === "approved").reduce((a, p) => a + p.amount, 0),
    rejected: payments.filter(p => p.status === "rejected").length,
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Aprovados" value={payments.filter(p => p.status === "approved").length} hint={brl(totals.approved)} />
        <StatCard label="Recusados" value={totals.rejected} tone={totals.rejected ? "bad" : "default"} hint="Ofereça ajuda pelo WhatsApp" />
        <StatCard label="Recorrência" value={payments.filter(p => p.source === "mercadopago").length} hint="Cobranças automáticas" />
        <StatCard label="Manuais" value={payments.filter(p => p.source === "admin").length} hint="Registrados por você" />
      </div>
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {(["all", "approved", "rejected", "pending", "refunded", "canceled"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn("shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold", filter === f ? "bg-ink text-paper" : "bg-white text-stone ring-1 ring-ink/10")}
          >
            {{ all: "Todos", approved: "Aprovados", rejected: "Recusados", pending: "Pendentes", refunded: "Reembolsados", canceled: "Cancelados" }[f]}{" "}
            <span className="opacity-60">{f === "all" ? payments.length : payments.filter(p => p.status === f).length}</span>
          </button>
        ))}
      </div>
      {sync.lastResult && (
        <p className="mt-3 text-[12px] text-stone">Pagamentos vindos do Mercado Pago aparecem automaticamente (verificação a cada 5 min com o painel aberto).</p>
      )}
      <div className="mt-4 grid gap-2.5">
        {list.length === 0 && <div className="rounded-[22px] border border-dashed border-ink/15 bg-white p-8 text-center text-[13.5px] text-stone">Nenhum pagamento neste filtro.</div>}
        {list.map(p => (
          <article key={p.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14.5px] font-semibold">{p.clientName || p.siteName || p.ownerEmail}</span>
                  <PaymentTag status={p.status} />
                  {p.status === "rejected" && p.resolved && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10.5px] font-semibold text-stone">Resolvido</span>}
                </div>
                <div className="mt-0.5 truncate text-[12.5px] text-stone">
                  {p.siteName} · {p.ownerEmail} {p.clientWhatsapp ? `· ${formatPhone(p.clientWhatsapp)}` : ""}
                </div>
                <div className="mt-1 text-[12px] text-stone">
                  {fmtDateTime(p.date)} · {p.source === "mercadopago" ? "cobrança automática" : p.source === "admin" ? "registro manual" : "checkout"}
                  {p.cardBrand && ` · ${p.cardBrand}${p.cardLast4 ? ` •••• ${p.cardLast4}` : ""}`}
                  {p.statusDetail && ` · ${mpDetailLabel(p.statusDetail)}`}
                </div>
              </div>
              <div className="font-display text-[24px] leading-none">{brl(p.amount)}</div>
            </div>
            {(p.status === "rejected" || p.status === "pending") && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <WhatsAppAction
                  number={p.clientWhatsapp}
                  message={`Olá${p.clientName ? ` ${p.clientName.split(" ")[0]}` : ""}! Aqui é da Vitrion Sites. Houve um problema com o pagamento do site "${p.siteName}" (${mpDetailLabel(p.statusDetail) || "cartão recusado"}). Posso te ajudar a atualizar o cartão e deixar seu site no ar?`}
                  label="Ajudar no WhatsApp"
                />
                {p.siteId && (
                  <Link href={`/painel/${p.siteId}`} className="rounded-full border border-ink/15 px-3 py-2 text-[12.5px] font-semibold">
                    Editar site
                  </Link>
                )}
                {!p.resolved && (
                  <button
                    onClick={async () => {
                      await updatePayment(p.id, { resolved: true, resolvedAt: new Date() });
                      toast.success("Marcado como resolvido");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-2 text-[12.5px] font-semibold"
                  >
                    <CheckCheck className="size-3.5" /> Resolvido
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mercado Pago                                                        */
/* ------------------------------------------------------------------ */

export function MercadoPagoPanel() {
  const { mp, setMp, config, sync, runSync, autoSync, setAutoSync, sites } = useAdminData();
  const [publicKey, setPublicKey] = useState("");
  const [token, setToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPublicKey(mp?.publicKey ?? "");
    setToken(mp?.accessToken ?? "");
    setWebhookSecret(mp?.webhookSecret ?? "");
  }, [mp?.publicKey, mp?.accessToken, mp?.webhookSecret]);

  const credentialsReady = !!mp?.publicKey && !!mp?.accessToken;
  const checkoutReady = credentialsReady && mp?.lastTestOk === true && config.checkoutEnabled && config.mpPublicKey === mp.publicKey;
  const recurring = (sites ?? []).filter(s => s.subscription?.mpPreapprovalId).length;

  const save = async () => {
    setSaving(true);
    try {
      const patch = { publicKey: publicKey.trim(), accessToken: token.trim(), webhookSecret: webhookSecret.trim() };
      await saveMpCredentials(patch);
      await savePublicConfig({ mpPublicKey: patch.publicKey });
      setMp({ ...(mp ?? { publicKey: "", accessToken: "", env: "production" as const }), ...patch });
      toast.success("Credenciais salvas. Teste a conexão para liberar o checkout no site.");
    } catch {
      toast.error("Não foi possível salvar. Verifique as regras do Firestore.");
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    if (!token.trim()) return toast.error("Cole o Access Token");
    if (!publicKey.trim()) return toast.error("Cole também a Public Key");
    setTesting(true);
    try {
      const me = await testConnection(token.trim());
      const verified = {
        publicKey: publicKey.trim(),
        accessToken: token.trim(),
        lastTestAt: new Date(),
        lastTestOk: true,
        lastTestMessage: `Conectado a ${me.nickname || me.id}`,
        env: token.startsWith("APP_USR") ? "production" as const : "test" as const,
      };
      await saveMpCredentials(verified);
      await savePublicConfig({ mpPublicKey: verified.publicKey, checkoutEnabled: true });
      setMp(m => ({ ...(m ?? { publicKey: "", accessToken: "", env: "production" as const }), ...verified }));
      toast.success(`Conexão OK: ${me.nickname || me.email}. Checkout com cartão ativado no site.`);
    } catch (err) {
      const msg = (err as Error).message || "Token inválido";
      await saveMpCredentials({ lastTestAt: new Date(), lastTestOk: false, lastTestMessage: msg }).catch(() => undefined);
      setMp(m => (m ? { ...m, lastTestOk: false, lastTestMessage: msg, lastTestAt: new Date() } : m));
      toast.error(`Falha na conexão: ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <SectionCard
        title="Credenciais de produção"
        description="Encontre em Mercado Pago → Seu negócio → Configurações → Gerenciar integrações e aplicativos. Use as credenciais de produção da aplicação “Checkout Pro / Online”. O Access Token fica guardado só para administradores."
      >
        <div className={cn("flex items-center gap-2 rounded-2xl px-4 py-3 text-[13px] font-semibold", checkoutReady ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900")}>
          {checkoutReady ? <ShieldCheck className="size-4" /> : <KeyRound className="size-4" />}
          {checkoutReady
            ? "Checkout com cartão testado e publicado"
            : credentialsReady
              ? "Credenciais salvas; teste a conexão para publicar o checkout"
              : "Cole as duas chaves para configurar o pagamento"}
        </div>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-semibold">Public Key</span>
          <input value={publicKey} onChange={e => setPublicKey(e.target.value)} placeholder="APP_USR-xxxxxxxx-xxxx-xxxx" className="field font-mono text-[13px]" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-semibold">Access Token</span>
          <div className="relative">
            <input
              value={token}
              onChange={e => setToken(e.target.value)}
              type={showToken ? "text" : "password"}
              placeholder="APP_USR-xxxxxxxxxxxxxxxxxxxx"
              className="field pr-12 font-mono text-[13px]"
              autoComplete="off"
            />
            <button type="button" onClick={() => setShowToken(v => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-stone">
              {showToken ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </label>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-semibold">Segredo de assinatura do webhook</span>
          <div className="relative">
            <input
              value={webhookSecret}
              onChange={e => setWebhookSecret(e.target.value)}
              type={showWebhookSecret ? "text" : "password"}
              placeholder="Cole o segredo da aplicação Mercado Pago"
              className="field pr-12 font-mono text-[13px]"
              autoComplete="off"
            />
            <button type="button" onClick={() => setShowWebhookSecret(v => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-stone" aria-label={showWebhookSecret ? "Ocultar segredo" : "Mostrar segredo"}>
              {showWebhookSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <span className="text-[11.5px] leading-relaxed text-stone">Necessário para verificar a assinatura criptográfica das notificações. Cadastre o evento <strong>Pagamentos</strong> no painel de desenvolvedores.</span>
        </label>
        <div className="grid gap-1.5 rounded-2xl bg-paper p-4">
          <span className="text-[12px] font-semibold">URL de notificação (webhook Pix)</span>
          <code className="break-all text-[11px] text-stone">{typeof window !== "undefined" ? `${window.location.origin}/api/mp-webhook` : "https://vitrionsites.vercel.app/api/mp-webhook"}</code>
          <span className="text-[11.5px] leading-relaxed text-stone">Use a URL do seu domínio de produção. Ative o evento <strong>Pagamentos</strong> e copie o segredo de assinatura para o campo acima.</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar credenciais
          </button>
          <button onClick={() => void test()} disabled={testing} className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-5 py-3 text-[13.5px] font-semibold disabled:opacity-60">
            {testing ? <Loader2 className="size-4 animate-spin" /> : <PlugZap className="size-4" />} Testar conexão
          </button>
        </div>
        {mp?.lastTestMessage && (
          <p className={cn("text-[12.5px]", mp.lastTestOk ? "text-emerald-700" : "text-red-700")}>
            {mp.lastTestOk ? "✓" : "✕"} {mp.lastTestMessage} · {fmtDateTime(mp.lastTestAt)}
          </p>
        )}
      </SectionCard>

      <div className="grid content-start gap-5">
        <SectionCard title="Sincronização" description="Consulta o Mercado Pago para saber quais clientes pagaram e quais tiveram erro. Novos pagamentos viram alertas na visão geral.">
          <div className="grid gap-3 rounded-2xl bg-paper p-4 text-[13px]">
            <div className="flex justify-between">
              <span className="text-stone">Assinaturas no Mercado Pago</span>
              <strong>{recurring}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-stone">Última sincronização</span>
              <strong>{sync.lastResult ? fmtDateTime(sync.lastResult.at) : mp?.lastSyncAt ? fmtDateTime(mp.lastSyncAt) : "—"}</strong>
            </div>
            {sync.lastResult && (
              <div className="flex justify-between">
                <span className="text-stone">Último resultado</span>
                <strong>
                  {sync.lastResult.updated} atualizados · {sync.lastResult.events} novos
                </strong>
              </div>
            )}
          </div>
          <button
            onClick={() => void runSync()}
            disabled={sync.syncing || !mp?.accessToken}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", sync.syncing && "animate-spin")} />
            {sync.syncing ? (sync.progress ? `Sincronizando ${sync.progress.done}/${sync.progress.total}` : "Sincronizando...") : "Sincronizar agora"}
          </button>
          <ToggleRow label="Verificar automaticamente" description="A cada 5 minutos enquanto o painel estiver aberto" checked={autoSync} onChange={setAutoSync} />
        </SectionCard>

        <section className="rounded-[22px] bg-ink p-5 text-paper">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <BadgeDollarSign className="size-4 text-lime" /> Como funciona a cobrança
          </div>
          <ol className="mt-3 grid gap-2 text-[12.5px] leading-relaxed text-paper/75">
            <li>1. O cliente escolhe cartão (cobrança automática) ou Pix no checkout do próprio site.</li>
            <li>2. Cartão cria assinatura recorrente; Pix é confirmado por consulta e webhook e precisa ser pago manualmente a cada mês.</li>
            <li>3. Ele pode cancelar quando quiser pelo painel — o site segue até o vencimento.</li>
            <li>4. Sem pagamento, o site sai do ar no vencimento, mas nada é apagado.</li>
            <li>5. Aprovações e recusas aparecem aqui e na visão geral, com WhatsApp do cliente.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ajustes                                                             */
/* ------------------------------------------------------------------ */

export function SettingsPanel() {
  const { config, mp } = useAdminData();
  const [form, setForm] = useState({
    price: String(config.price),
    graceDays: String(config.graceDays),
    supportWhatsapp: config.supportWhatsapp,
    brandName: config.brandName,
    maintenanceMessage: config.maintenanceMessage,
    checkoutEnabled: config.checkoutEnabled,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      price: String(config.price),
      graceDays: String(config.graceDays),
      supportWhatsapp: config.supportWhatsapp,
      brandName: config.brandName,
      maintenanceMessage: config.maintenanceMessage,
      checkoutEnabled: config.checkoutEnabled,
    });
  }, [config.price, config.graceDays, config.supportWhatsapp, config.brandName, config.maintenanceMessage, config.checkoutEnabled]);

  const price = Number(form.price.replace(",", ".")) || 0;

  const save = async () => {
    setSaving(true);
    try {
      await savePublicConfig({
        price,
        priceLabel: brl(price),
        graceDays: Math.max(0, Number(form.graceDays) || 0),
        supportWhatsapp: form.supportWhatsapp.replace(/\D/g, ""),
        brandName: form.brandName.trim() || "Vitrion Sites",
        maintenanceMessage: form.maintenanceMessage,
        checkoutEnabled: form.checkoutEnabled && !!mp?.publicKey,
      });
      toast.success("Ajustes salvos");
    } catch {
      toast.error("Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <SectionCard title="Preço e regras" description="Vale para todos os sites. Os clientes veem o valor atualizado na vitrine e no checkout.">
        <div className="grid grid-cols-2 gap-3">
          <EField label="Mensalidade (R$)" value={form.price} onChange={v => setForm(f => ({ ...f, price: v.replace(/[^\d,.]/g, "") }))} />
          <EField label="Carência (dias)" value={form.graceDays} onChange={v => setForm(f => ({ ...f, graceDays: v.replace(/\D/g, "") }))} hint="Dias após o vencimento antes de sair do ar" />
        </div>
        <EField label="WhatsApp de suporte" value={formatPhone(form.supportWhatsapp)} onChange={v => setForm(f => ({ ...f, supportWhatsapp: v.replace(/\D/g, "").slice(0, 13) }))} />
        <EField label="Nome da marca" value={form.brandName} onChange={v => setForm(f => ({ ...f, brandName: v }))} />
        <EField label="Aviso na vitrine" value={form.maintenanceMessage} onChange={v => setForm(f => ({ ...f, maintenanceMessage: v }))} multiline rows={2} hint="Opcional. Ex.: “Promoção de lançamento — primeiro mês com 50% OFF”." />
        <ToggleRow
          label="Pagamento no site habilitado"
          description={mp?.publicKey ? "Usa as chaves do Mercado Pago" : "Desative se preferir vender por link externo"}
          checked={form.checkoutEnabled && !!mp?.publicKey}
          onChange={v => setForm(f => ({ ...f, checkoutEnabled: v }))}
        />
        <button onClick={() => void save()} disabled={saving} className="inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper disabled:opacity-60">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar ajustes
        </button>
      </SectionCard>
      <AdminsCard />
      <BillingMigrationPanel />
    </div>
  );
}

function AdminsCard() {
  const { user } = useFirebaseAuth();
  const [admins, setAdmins] = useState<{ uid: string; email?: string }[]>([]);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");

  const load = () => void listAdmins().then(setAdmins);
  useEffect(load, []);

  return (
    <SectionCard title="Administradores" description="Seu e-mail principal (excellentservices.excel@gmail.com) sempre tem acesso. Adicione outros pelo UID do Firebase Auth deles.">
      <div className="rounded-2xl bg-paper p-4">
        <div className="text-[13px] font-semibold">excellentservices.excel@gmail.com</div>
        <div className="text-[12px] text-stone">Administrador principal {user?.uid ? `· ${user.uid}` : ""}</div>
      </div>
      {admins.map(a => (
        <div key={a.uid} className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold">{a.email || a.uid}</div>
            <div className="truncate font-mono text-[11.5px] text-stone">{a.uid}</div>
          </div>
          <button
            onClick={async () => {
              await removeAdmin(a.uid);
              load();
            }}
            className="rounded-full p-2 text-stone hover:text-red-700"
            aria-label="Remover"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="e-mail" className="field h-11 text-[13px]" />
        <input value={uid} onChange={e => setUid(e.target.value)} placeholder="UID do Firebase" className="field h-11 font-mono text-[12.5px]" />
        <button
          disabled={!uid.trim()}
          onClick={async () => {
            await addAdmin(uid.trim(), email.trim());
            setUid("");
            setEmail("");
            load();
            toast.success("Administrador adicionado");
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-paper disabled:opacity-50"
        >
          <UserPlus className="size-4" /> Adicionar
        </button>
      </div>
      <div className="flex items-center gap-2 text-[12px] text-stone">
        <Check className="size-3.5" /> O UID aparece no Firebase Console → Authentication.
      </div>
    </SectionCard>
  );
}
