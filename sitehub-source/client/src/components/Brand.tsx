import { useEffect, useState } from "react";
import { getSettings } from "@/config";

export function Wordmark({ className = "" }: { className?: string }) {
  const [name, setName] = useState(getSettings().brandName);
  useEffect(() => {
    const upd = () => setName(getSettings().brandName);
    window.addEventListener("vitrine:settings-changed", upd);
    return () => window.removeEventListener("vitrine:settings-changed", upd);
  }, []);
  return (
    <span className={`inline-flex items-baseline gap-0.5 ${className}`}>
      <span className="font-display text-[28px] italic leading-none tracking-tight">{name}</span>
      <span className="mb-0.5 size-2.5 rounded-full bg-lime ring-1 ring-ink/80" />
    </span>
  );
}
