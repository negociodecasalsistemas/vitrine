import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  getMpCredentials,
  saveMpCredentials,
  subscribeAllPayments,
  subscribeAllSites,
  subscribePublicConfig,
  DEFAULT_PUBLIC_CONFIG,
  type MpCredentials,
  type PaymentEvent,
  type PublicConfig,
  type Site,
} from "@/lib/db";
import { syncAllSites } from "@/lib/mercadopago";

const AUTOSYNC_KEY = "vitrion:autosync";
const AUTOSYNC_MS = 5 * 60 * 1000;

interface SyncInfo {
  syncing: boolean;
  progress: { done: number; total: number } | null;
  lastResult: { updated: number; events: number; errors: number; at: Date } | null;
}

interface AdminDataValue {
  sites: Site[] | null;
  payments: PaymentEvent[];
  config: PublicConfig;
  mp: MpCredentials | null;
  setMp: (m: MpCredentials | null | ((m: MpCredentials | null) => MpCredentials | null)) => void;
  sync: SyncInfo;
  autoSync: boolean;
  setAutoSync: (v: boolean) => void;
  runSync: (silent?: boolean) => Promise<void>;
}

const Ctx = createContext<AdminDataValue | null>(null);

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[] | null>(null);
  const [payments, setPayments] = useState<PaymentEvent[]>([]);
  const [config, setConfig] = useState<PublicConfig>(DEFAULT_PUBLIC_CONFIG);
  const [mp, setMp] = useState<MpCredentials | null>(null);
  const [autoSync, setAutoSyncState] = useState(() => localStorage.getItem(AUTOSYNC_KEY) !== "0");
  const [sync, setSync] = useState<SyncInfo>({ syncing: false, progress: null, lastResult: null });
  const sitesRef = useRef<Site[]>([]);
  const mpRef = useRef<MpCredentials | null>(null);
  const running = useRef(false);

  useEffect(() => {
    const a = subscribeAllSites(list => {
      sitesRef.current = list;
      setSites(list);
    });
    const b = subscribeAllPayments(setPayments);
    const c = subscribePublicConfig(setConfig);
    getMpCredentials().then(m => {
      mpRef.current = m;
      setMp(m);
    });
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const runSync = useCallback(async (silent = false) => {
    const token = mpRef.current?.accessToken;
    if (!token) {
      if (!silent) toast.error("Salve o Access Token do Mercado Pago primeiro.");
      return;
    }
    if (running.current) return;
    running.current = true;
    setSync(s => ({ ...s, syncing: true, progress: null }));
    try {
      const res = await syncAllSites(token, sitesRef.current, (done, total) => setSync(s => ({ ...s, progress: { done, total } })));
      const at = new Date();
      setSync(s => ({ ...s, syncing: false, progress: null, lastResult: { ...res, at } }));
      await saveMpCredentials({ lastSyncAt: at }).catch(() => undefined);
      mpRef.current = mpRef.current ? { ...mpRef.current, lastSyncAt: at } : mpRef.current;
      setMp(m => (m ? { ...m, lastSyncAt: at } : m));
      if (!silent) {
        if (res.updated || res.events)
          toast.success(`Sincronizado: ${res.updated} assinatura(s) atualizada(s), ${res.events} pagamento(s) novo(s).`);
        else toast("Tudo em dia com o Mercado Pago.");
      }
    } catch (err) {
      setSync(s => ({ ...s, syncing: false, progress: null }));
      if (!silent) toast.error((err as Error).message || "Falha ao sincronizar com o Mercado Pago.");
    } finally {
      running.current = false;
    }
  }, []);

  const setAutoSync = useCallback((v: boolean) => {
    localStorage.setItem(AUTOSYNC_KEY, v ? "1" : "0");
    setAutoSyncState(v);
  }, []);

  // Sincronização automática a cada 5 minutos (enquanto o painel estiver aberto).
  useEffect(() => {
    if (!autoSync || !mp?.accessToken) return;
    const first = setTimeout(() => void runSync(true), 4000);
    const id = setInterval(() => void runSync(true), AUTOSYNC_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [autoSync, mp?.accessToken, runSync]);

  const value = useMemo<AdminDataValue>(
    () => ({
      sites,
      payments,
      config,
      mp,
      setMp: (next: MpCredentials | null | ((m: MpCredentials | null) => MpCredentials | null)) => {
        setMp(prev => {
          const m = typeof next === "function" ? next(prev) : next;
          mpRef.current = m;
          return m;
        });
      },
      sync,
      autoSync,
      setAutoSync,
      runSync,
    }),
    [sites, payments, config, mp, sync, autoSync, setAutoSync, runSync],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdminData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAdminData precisa do AdminDataProvider");
  return v;
}

/** Métricas calculadas do painel. */
export function useAdminMetrics() {
  const { sites, payments } = useAdminData();
  return useMemo(() => {
    const list = sites ?? [];
    const now = Date.now();
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const live = list.filter(s => s.status === "active" && !s.blockedByAdmin && s.subscription?.nextPaymentDate && s.subscription.nextPaymentDate.getTime() >= now);
    const mrr = live.reduce((sum, s) => sum + (s.subscription?.amount || 0), 0);
    const approvedMonth = payments.filter(p => p.status === "approved" && p.date && p.date.getTime() >= monthStart.getTime());
    const revenueMonth = approvedMonth.reduce((sum, p) => sum + p.amount, 0);
    const approvedTotal = payments.filter(p => p.status === "approved").reduce((sum, p) => sum + p.amount, 0);
    const newClients = list.filter(s => s.createdAt && s.createdAt.getTime() >= monthStart.getTime()).length;
    return { sites: list, live, mrr, revenueMonth, revenueMonthCount: approvedMonth.length, approvedTotal, newClients };
  }, [sites, payments]);
}
