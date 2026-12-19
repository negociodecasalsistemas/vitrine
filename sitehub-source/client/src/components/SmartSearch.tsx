import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import { NICHES } from "@/data/niches";
import { CATEGORIES } from "@/data/categories";
import { POPULAR_SEARCHES, searchNiches } from "@/lib/search";
import { sitePath } from "@/lib/siteRoutes";

const PLACEHOLDERS = ["dentista", "barbearia", "pizzaria", "oficina mecânica", "clínica veterinária", "imobiliária", "curso de inglês", "cabeleireiro"];

export default function SmartSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phIdx, setPhIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setPhIdx(i => (i + 1) % PLACEHOLDERS.length), 2600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => searchNiches(NICHES, value).slice(0, 6), [value]);
  const showDropdown = focused && value.trim().length > 0;

  const go = (slug: string) => {
    navigate(sitePath(slug));
    setFocused(false);
    inputRef.current?.blur();
  };

  return (
    <div className="relative z-50 w-full">
      <form
        onSubmit={e => {
          e.preventDefault();
          if (results[0]) go(results[0].niche.slug);
        }}
        className={`group relative flex items-center gap-3 rounded-[22px] border bg-white px-5 py-2 shadow-[0_20px_60px_-30px_rgba(14,14,16,0.35)] transition sm:rounded-full ${focused ? "border-ink" : "border-ink/10 hover:border-ink/25"}`}
      >
        <Search className="size-5 shrink-0 text-stone" />
        <div className="relative flex-1">
          <input
            ref={inputRef}
            value={value}
            onChange={e => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 160)}
            className="h-12 w-full bg-transparent text-[16px] outline-none placeholder:text-transparent sm:text-[17px]"
            aria-label="Pesquisar tipo de site"
            placeholder={PLACEHOLDERS[phIdx]}
          />
          {!value && (
            <span key={phIdx} className="pointer-events-none absolute inset-y-0 left-0 flex animate-fade-up items-center text-[16px] text-stone/70 sm:text-[17px]">
              Ex.: <span className="ml-1.5 font-medium text-ink">{PLACEHOLDERS[phIdx]}</span>
            </span>
          )}
        </div>
        {value ? (
          <button type="button" onClick={() => onChange("")} aria-label="Limpar busca" className="grid size-8 place-items-center rounded-full hover:bg-ink/5">
            <X className="size-4" />
          </button>
        ) : (
          <kbd className="hidden rounded-lg border border-ink/10 px-2 py-1 text-[12px] text-stone sm:block">/</kbd>
        )}
        <button type="submit" className="hidden h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-paper transition hover:bg-ink/85 sm:inline-flex">
          Encontrar <CornerDownLeft className="size-3.5 opacity-60" />
        </button>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-[100] overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_30px_80px_-30px_rgba(14,14,16,0.4)]">
          {results.length > 0 ? (
            <ul className="p-2">
              {results.map(({ niche, matched }) => {
                const cat = CATEGORIES.find(c => c.id === niche.category);
                return (
                  <li key={niche.slug}>
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => go(niche.slug)}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-paper"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper font-display text-[18px] ring-1 ring-ink/10">
                        {niche.brand.name[0]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{niche.name}</span>
                        <span className="block truncate text-[12.5px] text-stone">
                          {cat?.label}
                          {matched.length > 0 && <> · corresponde a “{Array.from(new Set(matched)).slice(0, 3).join(", ")}”</>}
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 text-stone" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-6 text-[14.5px] text-stone">
              Nenhum modelo para “{value}”. Tente algo como <button className="font-semibold text-ink underline" onMouseDown={e => e.preventDefault()} onClick={() => onChange("dentista")}>dentista</button>.
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-stone">Mais buscados:</span>
        {POPULAR_SEARCHES.map(s => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className="rounded-full border border-ink/10 bg-white/60 px-3 py-1.5 text-[13px] font-medium transition hover:border-ink hover:bg-white"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
