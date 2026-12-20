import type { ReactNode } from "react";
import { Link } from "wouter";
import { AlertTriangle, ArrowLeft, LogOut } from "lucide-react";
import { STATUS_LABEL, type EffectiveStatus } from "@/lib/db";
import { whatsappLink, formatPhone } from "@/lib/format";
import { Wordmark } from "@/components/Brand";
import { WhatsAppIcon } from "@/components/demo/DemoSite";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<EffectiveStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  expiring: "bg-amber-50 text-amber-700 ring-amber-600/25",
  expired: "bg-red-50 text-red-700 ring-red-600/20",
  unpaid: "bg-stone-100 text-stone-700 ring-stone-500/20",
  pending: "bg-stone-100 text-stone-700 ring-stone-500/20",
  canceled: "bg-stone-100 text-stone-600 ring-stone-500/20",
  blocked: "bg-zinc-900 text-white ring-zinc-900",
};

export function StatusPill({ status, className }: { status: EffectiveStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold ring-1", STATUS_STYLE[status], className)}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "active" || status === "expiring" ? "bg-emerald-500" : status === "blocked" ? "bg-lime" : "bg-current opacity-60",
        )}
      />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function WhatsAppAction({
  number,
  message,
  label = "WhatsApp",
  compact = false,
  className,
}: {
  number?: string;
  message: string;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const href = whatsappLink(number ?? "", message);
  const disabled = !number;
  if (disabled)
    return (
      <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-2 text-[12.5px] font-medium text-stone", className)}>
        Sem WhatsApp
      </span>
    );
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={number ? `Conversar com ${formatPhone(number)}` : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#25D366] px-3 py-2 text-[12.5px] font-semibold text-white transition hover:brightness-95",
        className,
      )}
    >
      <WhatsAppIcon className="size-4" />
      {!compact && label}
    </a>
  );
}

export function PanelShell({
  title,
  kicker,
  subtitle,
  backHref = "/",
  backLabel = "Vitrine",
  right,
  children,
  container = "max-w-[1200px]",
}: {
  title: ReactNode;
  kicker?: string;
  subtitle?: ReactNode;
  backHref?: string;
  backLabel?: string;
  right?: ReactNode;
  children: ReactNode;
  container?: string;
}) {
  return (
    <div className="min-h-screen bg-paper paper-grid text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
        <div className={cn("mx-auto flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6", container)}>
          <Link href="/" className="shrink-0">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">{right}</div>
        </div>
      </header>
      <main className={cn("mx-auto px-4 pb-24 pt-6 sm:px-6 sm:pt-10", container)}>
        {(kicker || title) && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              {kicker && <span className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-stone">{kicker}</span>}
              <h1 className="mt-2 font-display text-[40px] leading-none sm:text-[52px]">{title}</h1>
              {subtitle && <p className="mt-3 max-w-2xl text-[14.5px] text-stone sm:text-[15px]">{subtitle}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {backHref && (
                <Link href={backHref} className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-2 text-[13px] font-medium text-stone hover:text-ink">
                  <ArrowLeft className="size-3.5" /> {backLabel}
                </Link>
              )}
            </div>
          </div>
        )}
        <div className="mt-6 sm:mt-8">{children}</div>
      </main>
    </div>
  );
}

export function LogoutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <button onClick={onLogout} className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 py-2 text-[13px] font-medium hover:bg-ink/5">
      <LogOut className="size-3.5" /> <span className="hidden sm:inline">Sair</span>
    </button>
  );
}

export function Notice({ children, tone = "warn" }: { children: ReactNode; tone?: "warn" | "info" | "danger" }) {
  const styles = {
    warn: "bg-amber-50 text-amber-900 ring-amber-600/20",
    info: "bg-sky-50 text-sky-900 ring-sky-600/15",
    danger: "bg-red-50 text-red-800 ring-red-600/20",
  }[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl p-4 text-[13.5px] leading-relaxed ring-1", styles)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "good" | "bad" | "warn" }) {
  const tones = {
    default: "bg-white",
    good: "bg-ink text-paper",
    bad: "bg-red-50",
    warn: "bg-amber-50",
  }[tone];
  return (
    <div className={cn("rounded-[22px] p-4 ring-1 ring-ink/10 sm:p-5", tones)}>
      <div className={cn("text-[11.5px] font-semibold uppercase tracking-[0.12em]", tone === "good" ? "text-paper/60" : "text-stone")}>{label}</div>
      <div className="mt-2 font-display text-[32px] leading-none sm:text-[38px]">{value}</div>
      {hint && <div className={cn("mt-2 text-[12.5px]", tone === "good" ? "text-paper/70" : "text-stone")}>{hint}</div>}
    </div>
  );
}
