import { useState } from "react";
import { Link } from "wouter";
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Unlock,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminData } from "./AdminData";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import {
  addPaymentEvent,
  adminExtend,
  adminSetNextDate,
  adminUpdateSite,
  computeStatus,
  createAdminSite,
  deleteSite,
  STATUS_LABEL,
  type EffectiveStatus,
  type Site,
} from "@/lib/db";
import { cancelPreapproval } from "@/lib/mercadopago";
import { brl, daysUntil, fmtDate, formatPhone, whatsappLink } from "@/lib/format";
import { nicheBySlug } from "@/data/niches";
import { NICHES } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import PalettePicker from "@/components/PalettePicker";
import { StatusPill, WhatsAppAction } from "@/components/panel";
import { cn } from "@/lib/utils";

const FILTERS: { key: "all" | EffectiveStatus | "attention"; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "active", label: "No ar" },
  { key: "expiring", label: "Vencendo" },
  { key: "attention", label: "Precisam de ação" },
  { key: "pending", label: "Sem pagamento" },
  { key: "blocked", label: "Suspensos" },
  { key: "canceled", label: "Cancelados" },
];

const needsAttention = (s: EffectiveStatus) => s === "expired" || s === "unpaid" || s === "pending";

export function SitesManager() {
  const { sites } = useAdminData();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const list = (sites ?? [])
    .map(s => ({ s, st: computeStatus(s) }))
    .filter(({ s, st }) => {
      if (filter === "attention") return needsAttention(st) || s.blockedByAdmin || !!s.subscription?.cancelRequestedAt;
      if (filter !== "all" && st !== filter) return false;
      if (!q.trim()) return true;
      const hay = `${s.content?.brandName ?? ""} ${s.businessName} ${s.ownerEmail} ${s.ownerName} ${s.whatsapp} ${s.nicheSlug} ${s.id}`.toLowerCase();
      return hay.includes(q.trim().toLowerCase());
    })
    .sort((a, b) => {
      const da = a.s.subscription?.nextPaymentDate?.getTime() ?? Infinity;
      const db = b.s.subscription?.nextPaymentDate?.getTime() ?? Infinity;
      return da - db;
    });

  const counts = (sites ?? []).reduce<Record<string, number>>((acc, s) => {
    const st = computeStatus(s);
    acc[st] = (acc[st] ?? 0) + 1;
    if (needsAttention(st)) acc.attention = (acc.attention ?? 0) + 1;
    acc.all = (acc.all ?? 0) + 1;
    return acc;
  }, {});
  const current = openId ? (sites ?? []).find(s => s.id === openId) : null;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nome, e-mail, telefone ou ID" className="field h-12 pl-11" />
        </div>
        <button onClick={() => setCreating(true)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-paper">
          <Plus className="size-4" /> Criar site para cliente
        </button>
      </div>
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition",
              filter === f.key ? "bg-ink text-paper" : "bg-white text-stone ring-1 ring-ink/10",
            )}
          >
            {f.label} <span className="opacity-60">{counts[f.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {sites === null ? (
        <div className="grid min-h-[200px] place-items-center">
          <Loader2 className="size-6 animate-spin text-stone" />
        </div>
      ) : list.length === 0 ? (
        <div className="mt-6 rounded-[24px] border border-dashed border-ink/15 bg-white p-10 text-center text-[14px] text-stone">
          Nenhum site encontrado com este filtro.
        </div>
      ) : (
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {list.map(({ s, st }) => (
            <SiteRow key={s.id} site={s} status={st} onManage={() => setOpenId(s.id)} />
          ))}
        </div>
      )}

      <Dialog open={!!current} onOpenChange={o => !o && setOpenId(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[26px] p-0 sm:max-w-xl">
          {current && <ManageSite site={current} onClose={() => setOpenId(null)} />}
        </DialogContent>
      </Dialog>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[26px] sm:max-w-lg">
          <CreateSite onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SiteRow({ site, status, onManage }: { site: Site; status: EffectiveStatus; onManage: () => void }) {
  const niche = nicheBySlug(site.nicheSlug);
  const pal = paletteById(isPaletteId(site.palette) ? site.palette : niche?.defaultColor);
  const due = site.subscription?.nextPaymentDate;
  const days = daysUntil(due);
  const name = site.content?.brandName || site.businessName || niche?.brand.name || "Site";
  const waMsg = `Olá${site.ownerName ? ` ${site.ownerName.split(" ")[0]}` : ""}! Aqui é da Vitrion Sites, falando sobre o site "${name}".`;

  return (
    <article className="rounded-[22px] border border-ink/10 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl font-display text-[17px] text-white" style={{ background: pal.swatch }}>
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold">{name}</h3>
            <StatusPill status={status} />
            {site.subscription?.cancelRequestedAt && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">Pediu cancelamento</span>}
          </div>
          <div className="mt-1 truncate text-[12.5px] text-stone">
            {niche?.name} · {pal.label} · {site.ownerEmail || "sem e-mail"}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
            {site.whatsapp ? (
              <a href={whatsappLink(site.whatsapp)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-ink hover:underline">
                <Phone className="size-3.5" /> {formatPhone(site.whatsapp)}
              </a>
            ) : (
              <span className="text-stone">Sem telefone</span>
            )}
            <span className={cn("inline-flex items-center gap-1.5", days !== null && days <= 3 ? "font-semibold text-red-700" : "text-stone")}>
              <CalendarClock className="size-3.5" />
              {due ? `${fmtDate(due)}${days !== null && days >= 0 ? ` · em ${days}d` : days !== null ? ` · venceu há ${Math.abs(days)}d` : ""}` : "Sem assinatura"}
            </span>
          </div>
          {site.lastEditedBy === "owner" && site.lastEditedAt && (
            <div className="mt-1 text-[11.5px] text-stone">Cliente editou em {fmtDate(site.lastEditedAt)}</div>
          )}
          {site.adminNote && <div className="mt-2 line-clamp-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-900">📝 {site.adminNote}</div>}
        </div>
      </div>
      <div className="mt-3.5 flex items-center gap-2">
        <WhatsAppAction number={site.whatsapp} message={waMsg} label="Conversar" className="flex-1 justify-center sm:flex-none" />
        <Link href={`/painel/${site.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-paper">
          <Pencil className="size-3.5" /> Editar
        </Link>
        <a href={`/s/${site.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-[12.5px] font-semibold" title="Abrir site">
          <ExternalLink className="size-3.5" />
        </a>
        <button onClick={onManage} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-[12.5px] font-semibold">
          <MoreHorizontal className="size-3.5" /> Gerenciar
        </button>
      </div>
    </article>
  );
}

function ActionBtn({ icon: Icon, children, onClick, tone = "default", disabled }: { icon: typeof Copy; children: React.ReactNode; onClick: () => void | Promise<void>; tone?: "default" | "danger" | "good"; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={disabled || busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onClick();
        } finally {
          setBusy(false);
        }
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold transition disabled:opacity-50",
        tone === "danger" && "border-red-200 text-red-700 hover:bg-red-50",
        tone === "good" && "border-emerald-200 text-emerald-800 hover:bg-emerald-50",
        tone === "default" && "border-ink/15 hover:bg-paper",
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />} {children}
    </button>
  );
}

function ManageSite({ site, onClose }: { site: Site; onClose: () => void }) {
  const { mp } = useAdminData();
  const { config } = usePublicConfig();
  const niche = nicheBySlug(site.nicheSlug);
  const status = computeStatus(site);
  const amount = site.subscription?.amount || config.price;
  const name = site.content?.brandName || site.businessName || niche?.brand.name || "seu site";
  const [note, setNote] = useState(site.adminNote ?? "");
  const [date, setDate] = useState(site.subscription?.nextPaymentDate ? site.subscription.nextPaymentDate.toISOString().slice(0, 10) : "");
  const link = `${window.location.origin}/s/${site.id}`;

  const refresh = () => undefined;

  return (
    <>
      <DialogHeader className="border-b border-ink/10 px-5 pb-4 pt-5 text-left sm:px-6">
        <div className="flex items-center gap-2">
          <StatusPill status={status} />
          <span className="text-[12px] text-stone">ID {site.id}</span>
        </div>
        <DialogTitle className="mt-2 font-display text-[28px] font-normal leading-tight">{name}</DialogTitle>
        <DialogDescription className="text-[13px]">
          {niche?.name} · {site.ownerEmail} {site.ownerName ? `· ${site.ownerName}` : ""}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 px-5 py-5 sm:px-6">
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-paper p-4 text-[13px]">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-stone">Mensalidade</div>
            <div className="mt-0.5 font-semibold">{brl(amount)}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-stone">Próxima cobrança</div>
            <div className="mt-0.5 font-semibold">{fmtDate(site.subscription?.nextPaymentDate)}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-stone">Assinatura MP</div>
            <div className="mt-0.5 truncate font-mono text-[12px]">{site.subscription?.mpPreapprovalId || "—"}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-stone">Status MP</div>
            <div className="mt-0.5 font-semibold">{site.subscription?.status || "—"}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={link} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-ink/15 px-3.5 py-2.5 text-[13px] font-semibold">
            <ExternalLink className="size-4" /> Abrir site
          </a>
          <ActionBtn
            icon={Copy}
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              toast.success("Link copiado");
            }}
          >
            Copiar link
          </ActionBtn>
          <WhatsAppAction
            number={site.whatsapp}
            message={`Olá${site.ownerName ? ` ${site.ownerName.split(" ")[0]}` : ""}! Aqui é da Vitrion Sites, falando sobre o site "${name}".`}
            label="WhatsApp"
          />
        </div>

        <section>
          <h4 className="text-[13.5px] font-semibold">Liberar acesso / registrar pagamento</h4>
          <p className="mt-0.5 text-[12px] text-stone">Use quando o cliente pagou por fora (Pix, dinheiro) ou você quer dar dias de cortesia.</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <ActionBtn icon={CheckCircle2} tone="good" onClick={async () => { await adminExtend(site.id, 7); toast.success("+7 dias"); }}>
              +7 dias
            </ActionBtn>
            <ActionBtn icon={CheckCircle2} tone="good" onClick={async () => { await adminExtend(site.id, 30); toast.success("+30 dias"); }}>
              +30 dias
            </ActionBtn>
            <ActionBtn
              icon={Wallet}
              onClick={async () => {
                await adminExtend(site.id, 30);
                await addPaymentEvent({
                  siteId: site.id,
                  ownerUid: site.ownerUid,
                  ownerEmail: site.ownerEmail,
                  clientName: site.ownerName,
                  clientWhatsapp: site.whatsapp,
                  siteName: name,
                  nicheSlug: site.nicheSlug,
                  amount,
                  status: "approved",
                  method: "manual",
                  source: "admin",
                  resolved: true,
                });
                toast.success("Pagamento manual registrado (+30 dias)");
              }}
            >
              1 mês pago
            </ActionBtn>
          </div>
          <div className="mt-2 flex gap-2">
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="field h-11 flex-1" />
            <ActionBtn
              icon={CalendarClock}
              disabled={!date}
              onClick={async () => {
                const d = new Date(`${date}T12:00:00`);
                await adminSetNextDate(site.id, d);
                toast.success(`Próxima cobrança em ${fmtDate(d)}`);
              }}
            >
              Definir data
            </ActionBtn>
          </div>
        </section>

        <section className="flex flex-wrap gap-2">
          {site.blockedByAdmin ? (
            <ActionBtn icon={Unlock} tone="good" onClick={async () => { await adminUpdateSite(site.id, { blockedByAdmin: false }); toast.success("Site liberado"); }}>
              Liberar site
            </ActionBtn>
          ) : (
            <ActionBtn icon={Ban} tone="danger" onClick={async () => { await adminUpdateSite(site.id, { blockedByAdmin: true }); toast("Site suspenso"); }}>
              Suspender site
            </ActionBtn>
          )}
          {site.subscription?.mpPreapprovalId && site.subscription?.status !== "cancelled" && (
            <ActionBtn
              icon={X}
              tone="danger"
              disabled={!mp?.accessToken}
              onClick={async () => {
                if (!confirm("Cancelar a assinatura recorrente no Mercado Pago? O cliente não será mais cobrado.")) return;
                await cancelPreapproval(mp!.accessToken, site.subscription.mpPreapprovalId!);
                await adminUpdateSite(site.id, { status: "canceled", "subscription.status": "cancelled", "subscription.autoRenew": false });
                toast.success("Assinatura cancelada no Mercado Pago");
              }}
            >
              Cancelar no MP
            </ActionBtn>
          )}
        </section>

        <section>
          <h4 className="text-[13.5px] font-semibold">Nota interna</h4>
          <div className="mt-2 flex gap-2">
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ex.: prefere ser contatado à noite" className="field h-11 flex-1" />
            <button
              onClick={async () => {
                await adminUpdateSite(site.id, { adminNote: note });
                toast.success("Nota salva");
                refresh();
              }}
              className="rounded-xl bg-ink px-4 text-[13px] font-semibold text-paper"
            >
              Salvar
            </button>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
          <Link href={`/painel/${site.id}`} onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13.5px] font-semibold text-paper">
            <Pencil className="size-4" /> Editar textos e fotos
          </Link>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-red-700 hover:underline">
                <Trash2 className="size-3.5" /> Excluir site
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-[24px]">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-display text-[26px] font-normal">Excluir definitivamente?</AlertDialogTitle>
                <AlertDialogDescription>Os textos e fotos deste site serão apagados para sempre. Se o cliente só parou de pagar, prefira suspendê-lo.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-full">Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="rounded-full bg-red-600 hover:bg-red-700"
                  onClick={async () => {
                    await deleteSite(site.id);
                    toast.success("Site excluído");
                    onClose();
                  }}
                >
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </>
  );
}

function CreateSite({ onDone }: { onDone: () => void }) {
  const { user } = useFirebaseAuth();
  const [form, setForm] = useState({ email: "", name: "", whatsapp: "", businessName: "", niche: NICHES[0]?.slug ?? "", palette: NICHES[0]?.defaultColor ?? "azul", days: "0" });
  const [saving, setSaving] = useState(false);
  const niche = nicheBySlug(form.niche);
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("Informe o e-mail do cliente");
    if (form.whatsapp.replace(/\D/g, "").length < 10) return toast.error("Informe o WhatsApp do cliente");
    setSaving(true);
    try {
      const id = await createAdminSite({
        admin: { uid: user.uid, email: user.email },
        ownerEmail: form.email,
        ownerName: form.name,
        whatsapp: form.whatsapp.replace(/\D/g, ""),
        businessName: form.businessName || niche?.brand.name || "",
        nicheSlug: form.niche,
        palette: form.palette,
        days: Number(form.days) || 0,
      });
      toast.success("Site criado! O cliente assume ao entrar com o e-mail.");
      onDone();
      window.location.href = `/painel/${id}`;
    } catch {
      toast.error("Não foi possível criar o site");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3.5 px-5 py-5 sm:px-6">
      <DialogHeader className="text-left">
        <DialogTitle className="font-display text-[28px] font-normal">Criar site para cliente</DialogTitle>
        <DialogDescription>Monte o site pelo e-mail do cliente. Ao entrar em “Acessar meu negócio”, ele passa a ver e editar o site.</DialogDescription>
      </DialogHeader>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">E-mail do cliente</span>
        <input type="email" value={form.email} onChange={e => set({ email: e.target.value })} className="field" placeholder="cliente@email.com" />
      </label>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-semibold">Nome</span>
          <input value={form.name} onChange={e => set({ name: e.target.value })} className="field" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] font-semibold">WhatsApp</span>
          <input value={formatPhone(form.whatsapp)} onChange={e => set({ whatsapp: e.target.value })} className="field" inputMode="tel" />
        </label>
      </div>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">Nome do negócio</span>
        <input value={form.businessName} onChange={e => set({ businessName: e.target.value })} className="field" placeholder={niche?.brand.name} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">Modelo</span>
        <select value={form.niche} onChange={e => set({ niche: e.target.value, palette: nicheBySlug(e.target.value)?.defaultColor ?? "azul" })} className="field">
          {NICHES.map(n => (
            <option key={n.slug} value={n.slug}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">Cor</span>
        <PalettePicker value={form.palette as never} onChange={p => set({ palette: p })} showLabels />
      </div>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-semibold">Liberar por (dias)</span>
        <select value={form.days} onChange={e => set({ days: e.target.value })} className="field">
          <option value="0">Não — aguardando pagamento</option>
          <option value="7">7 dias de teste</option>
          <option value="30">30 dias pagos por fora</option>
          <option value="60">60 dias</option>
          <option value="90">90 dias</option>
        </select>
      </label>
      <button disabled={saving} className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[14px] font-semibold text-paper disabled:opacity-60">
        {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Criar e personalizar
      </button>
    </form>
  );
}

