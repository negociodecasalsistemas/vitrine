import { usePublicConfig } from "@/contexts/PublicConfigContext";

export function Wordmark({ className = "" }: { className?: string }) {
  const { config } = usePublicConfig();
  return (
    <span className={`inline-flex shrink-0 items-baseline gap-0.5 whitespace-nowrap ${className}`}>
      <span className="font-display text-[23px] italic leading-none tracking-tight sm:text-[28px]">{config.brandName || "Vitrion Sites"}</span>
      <span className="mb-0.5 size-2.5 rounded-full bg-lime ring-1 ring-ink/80" />
    </span>
  );
}
