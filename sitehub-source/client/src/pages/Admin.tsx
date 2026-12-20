import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, BriefcaseBusiness, CreditCard, Gauge, Globe, Loader2, LogOut, RefreshCw, Settings2, ShieldCheck, TicketPercent } from "lucide-react";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { ADMIN_EMAILS, computeStatus } from "@/lib/db";
import { AdminDataProvider, useAdminData } from "@/components/admin/AdminData";
import { SitesManager } from "@/components/admin/SiteManager";
import { MercadoPagoPanel, OverviewPanel, PaymentsPanel, SettingsPanel } from "@/components/admin/tabs";
import { PromoTokensPanel } from "@/components/admin/PromoTokensPanel";
import { Wordmark } from "@/components/Brand";
import { cn } from "@/lib/utils";
import { fmtDateTime } from "@/lib/format";

type Tab = "overview" | "sites" | "payments" | "promos" | "mp" | "settings";

const TABS: { key: Tab; label: string; icon: typeof Gauge }[] = [
  { key: "overview", label: "Visão geral", icon: Gauge },
  { key: "sites", label: "Sites", icon: Globe },
  { key: "payments", label: "Pagamentos", icon: CreditCard },
  { key: "promos", label: "Tokens", icon: TicketPercent },
  { key: "mp", label: "Mercado Pago", icon: ShieldCheck },
  { key: "settings", label: "Ajustes", icon: Settings2 },
];

export default function Admin() {
  const { user, loading, isAdmin, logout } = useFirebaseAuth();
  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(window.location.search).get("aba") as Tab | null;
    return t && TABS.some(x => x.key === t) ? t : "overview";
  });

  useEffect(() => {
    document.title = "Painel Vitrion · Administração";
  }, []);

  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );

  if (!user || !isAdmin)
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid px-5 text-ink">
        <div className="w-full max-w-md rounded-[30px] border border-ink/10 bg-white p-8 text-center shadow-xl">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-lime">
            <ShieldCheck className="size-6" />
          </span>
          <h1 className="mt-6 font-display text-[38px] leading-none">Área restrita</h1>
          {!user ? (
            <p className="mt-3 text-[14.5px] text-stone">Entre com a conta de administrador para gerenciar a Vitrion.</p>
          ) : (
            <p className="mt-3 text-[14.5px] text-stone">
              A conta <strong className="text-ink">{user.email}</strong> não é administradora. Saia e entre com <strong className="text-ink">{ADMIN_EMAILS[0]}</strong>.
            </p>
          )}
          <div className="mt-7 flex flex-col gap-2">
            {!user ? (
              <Link href={`/meu-negocio?voltar=${encodeURIComponent("/admin")}`} className="rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper">
                Fazer login
              </Link>
            ) : (
              <button onClick={() => void logout()} className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper">
                <LogOut className="size-4" /> Sair desta conta
              </button>
            )}
            <Link href="/meu-negocio" className="rounded-full border border-ink/15 px-5 py-3.5 text-[14px] font-semibold">
              Acessar meu negócio
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <AdminDataProvider>
      <Shell tab={tab} setTab={setTab} />
    </AdminDataProvider>
  );
}

function Shell({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const { user, logout } = useFirebaseAuth();
  const { sites, payments, sync, runSync, mp } = useAdminData();

  const urgent = useMemo(() => {
    const list = sites ?? [];
    const rejected = payments.filter(p => p.status === "rejected" && !p.resolved).length;
    const attention = list.filter(s => ["expired", "unpaid", "pending"].includes(computeStatus(s))).length;
    return rejected + attention;
  }, [sites, payments]);

  const live = (sites ?? []).filter(s => ["active", "expiring"].includes(computeStatus(s))).length;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-ink text-paper">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-3 px-3 sm:h-16 sm:px-6">
          <Link href="/" className="shrink-0 [&_*]:text-paper">
            <Wordmark />
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full bg-lime/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-lime sm:inline-flex">
            <ShieldCheck className="size-3.5" /> Painel Vitrion
          </span>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden text-[12px] text-paper/60 lg:inline">
              {live} no ar · {sites?.length ?? 0} {sites?.length === 1 ? "site" : "sites"}{mp?.accessToken ? "" : " · MP não configurado"}
            </span>
            <button
              onClick={() => void runSync()}
              disabled={sync.syncing || !mp?.accessToken}
              title={sync.lastResult ? `Sincronizado ${fmtDateTime(sync.lastResult.at)}` : "Sincronizar com Mercado Pago"}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12.5px] font-semibold text-paper hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw className={cn("size-3.5", sync.syncing && "animate-spin")} />
              <span className="hidden sm:inline">{sync.syncing ? "Sincronizando" : "Sincronizar MP"}</span>
            </button>
            <Link href="/meu-negocio" className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12.5px] font-semibold text-paper hover:bg-white/15">
              <BriefcaseBusiness className="size-3.5" /> <span className="hidden sm:inline">Meu negócio</span>
            </Link>
            <button onClick={() => void logout()} className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/15" title={`Sair (${user?.email})`} aria-label="Sair">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
        <nav className="no-scrollbar mx-auto flex max-w-[1500px] gap-1 overflow-x-auto px-3 pb-2.5 sm:px-6">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition",
                tab === t.key ? "bg-paper text-ink" : "text-paper/70 hover:bg-white/10 hover:text-paper",
              )}
            >
              <t.icon className="size-3.5" /> {t.label}
              {t.key === "overview" && urgent > 0 && (
                <span className="ml-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{urgent > 9 ? "9+" : urgent}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1500px] px-3 pb-24 pt-5 sm:px-6 sm:pt-8">
        {urgent > 0 && tab !== "overview" && (
          <button onClick={() => setTab("overview")} className="mb-4 flex w-full items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-left text-[13px] text-amber-900 ring-1 ring-amber-600/20">
            <AlertTriangle className="size-4 shrink-0" />
            {urgent} cliente(s) precisam de atenção agora — toque para ver os alertas e falar por WhatsApp.
          </button>
        )}
        <div key={tab} className="animate-fade-up">
          {tab === "overview" && <OverviewPanel />}
          {tab === "sites" && <SitesManager />}
          {tab === "payments" && <PaymentsPanel />}
          {tab === "promos" && <PromoTokensPanel />}
          {tab === "mp" && <MercadoPagoPanel />}
          {tab === "settings" && <SettingsPanel />}
        </div>
      </main>
    </div>
  );
}
