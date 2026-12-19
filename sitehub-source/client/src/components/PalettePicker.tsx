import { PALETTES } from "@/data/palettes";
import type { PaletteId } from "@/data/types";

export default function PalettePicker({
  value,
  onChange,
  size = "md",
  showLabels = false,
}: {
  value: PaletteId;
  onChange: (id: PaletteId) => void;
  size?: "sm" | "md";
  showLabels?: boolean;
}) {
  const dim = size === "sm" ? "size-5" : "size-7";
  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
      {PALETTES.map(p => {
        const active = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            title={p.label}
            aria-label={`Cor ${p.label}`}
            aria-pressed={active}
            onClick={e => {
              e.stopPropagation();
              onChange(p.id);
            }}
            className={`group flex shrink-0 items-center gap-2 rounded-full transition ${showLabels ? "pr-3 pl-1 py-1" : ""} ${active ? (showLabels ? "bg-white ring-1 ring-ink/15 shadow-sm" : "") : "opacity-80 hover:opacity-100"}`}
          >
            <span
              className={`relative grid ${dim} place-items-center rounded-full transition ${active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "ring-1 ring-black/20"}`}
              style={{ background: p.swatch }}
            >
              {active && <span className="size-1.5 rounded-full" style={{ background: p.primaryInk === "#FFFFFF" || p.primaryInk === "#FFF8F2" ? "#fff" : "#111" }} />}
            </span>
            {showLabels && <span className="text-[13px] font-medium">{p.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
