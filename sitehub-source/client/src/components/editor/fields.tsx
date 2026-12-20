import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionCard({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm sm:p-6", className)}>
      <h3 className="text-[15.5px] font-semibold">{title}</h3>
      {description && <p className="mt-1 text-[12.5px] leading-relaxed text-stone">{description}</p>}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  rows = 3,
  hint,
  maxLength,
  type = "text",
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  maxLength?: number;
  type?: string;
}) {
  const count = maxLength ? `${(value ?? "").length}/${maxLength}` : null;
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center justify-between text-[12.5px] font-semibold text-ink">
        {label}
        {count && <span className={cn("font-normal", (value?.length ?? 0) > maxLength! * 0.95 ? "text-amber-700" : "text-stone")}>{count}</span>}
      </span>
      {multiline ? (
        <textarea value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} maxLength={maxLength} className="field min-h-[84px] resize-y" />
      ) : (
        <input value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} type={type} className="field" />
      )}
      {hint && <span className="text-[11.5px] leading-relaxed text-stone">{hint}</span>}
    </label>
  );
}

export function ListField<T>({
  label,
  items,
  onChange,
  newItem,
  render,
  addLabel = "Adicionar",
  max = 12,
  min = 0,
  itemTitle,
}: {
  label?: string;
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  addLabel?: string;
  max?: number;
  min?: number;
  itemTitle?: (item: T, index: number) => string;
}) {
  const update = (i: number, patch: Partial<T>) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const copy = [...items];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  };
  return (
    <div>
      {label && <div className="mb-2 text-[12.5px] font-semibold text-ink">{label}</div>}
      <div className="grid gap-2.5">
        {items.map((item, i) => (
          <div key={i} className="rounded-2xl border border-ink/10 bg-paper/60 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="truncate text-[11.5px] font-semibold uppercase tracking-wider text-stone">
                {i + 1}. {itemTitle ? itemTitle(item, i) : ""}
              </span>
              <div className="flex items-center gap-0.5">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-stone hover:bg-white disabled:opacity-30" aria-label="Mover para cima">
                  <ArrowUp className="size-3.5" />
                </button>
                <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-stone hover:bg-white disabled:opacity-30" aria-label="Mover para baixo">
                  <ArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  disabled={items.length <= min}
                  onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                  className="rounded-full p-1.5 text-stone hover:bg-white hover:text-red-700 disabled:opacity-30"
                  aria-label="Remover"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-2.5">{render(item, patch => update(i, patch), i)}</div>
          </div>
        ))}
      </div>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, newItem()])} className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink/25 px-3.5 py-2 text-[12.5px] font-semibold text-ink hover:bg-paper">
          <Plus className="size-3.5" /> {addLabel}
        </button>
      )}
    </div>
  );
}

export function InlineInput({ value, onChange, placeholder, className }: { value?: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return <input value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cn("field h-10 text-[13px]", className)} />;
}

export function ToggleRow({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white px-4 py-3">
      <span>
        <span className="block text-[13.5px] font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-[12px] text-stone">{description}</span>}
      </span>
      <span
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-ink/15")}
      >
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="peer sr-only" />
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </label>
  );
}

export function StringList({ label, items, onChange, placeholder, max = 6 }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number }) {
  return (
    <div>
      <div className="mb-2 text-[12.5px] font-semibold text-ink">{label}</div>
      <div className="grid gap-2">
        {items.map((v, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <InlineInput value={v} onChange={val => onChange(items.map((x, j) => (j === i ? val : x)))} placeholder={`${placeholder ?? "Texto"} ${i + 1}`} className="flex-1" />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="rounded-full p-2 text-stone hover:bg-paper hover:text-red-700"
              aria-label="Remover"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, ""])} className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink/25 px-3.5 py-2 text-[12.5px] font-semibold hover:bg-paper">
          <Plus className="size-3.5" /> Adicionar
        </button>
      )}
    </div>
  );
}
