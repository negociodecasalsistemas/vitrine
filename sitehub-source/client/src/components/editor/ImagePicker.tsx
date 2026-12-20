import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { compressImage, formatBytes } from "@/lib/images";
import { imageUrl } from "@/data/types";
import type { ImageResolver } from "@shared/siteContent";

export type AssetDraft = { key: string; data: string };

const newKey = () => {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "img" + Array.from(bytes, b => b.toString(36).padStart(2, "0")).join("").slice(0, 10);
};

export function ImagePicker({
  label,
  value,
  fallback,
  resolve,
  onChange,
  suggestions = [],
  aspect = "16/10",
  compact = false,
  hint,
}: {
  label: string;
  /** Referência salva ("@img:chave", id do Unsplash, URL). */
  value?: string;
  /** Imagem padrão do modelo quando não há escolha. */
  fallback?: string;
  resolve: ImageResolver;
  onChange: (ref: string | undefined, asset?: AssetDraft) => void;
  suggestions?: string[];
  aspect?: string;
  compact?: boolean;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<"none" | "gallery" | "url">("none");
  const [url, setUrl] = useState("");
  const current = resolve(value, fallback ?? "");
  const custom = !!value;

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem");
      return;
    }
    setBusy(true);
    try {
      const out = await compressImage(file);
      const asset = { key: newKey(), data: out.dataUrl };
      onChange(`@img:${asset.key}`, asset);
      toast.success(`Imagem otimizada (${formatBytes(out.bytes)})`);
    } catch {
      toast.error("Não foi possível processar esta imagem. Tente outra.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-ink">{label}</span>
        {custom && <span className="text-[11px] font-medium text-emerald-700">Personalizada</span>}
      </div>
      <div
        className={`group relative mt-2 overflow-hidden rounded-2xl bg-paper ring-1 ring-ink/10 ${compact ? "w-28" : "w-full"}`}
        style={{ aspectRatio: aspect }}
      >
        {current ? (
          <img src={imageUrl(current, 800)} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="grid h-full place-items-center text-stone">
            <ImagePlus className="size-6" />
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={e => void handleFile(e.target.files?.[0])} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-paper">
          <ImagePlus className="size-3.5" /> Enviar foto
        </button>
        {suggestions.length > 0 && (
          <button
            type="button"
            onClick={() => setSheet(sheet === "gallery" ? "none" : "gallery")}
            className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[12px] font-medium"
          >
            Galeria
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setUrl(custom && value && !value.startsWith("@img:") && !/^[\w-]{20,}$/.test(value) ? value : "");
            setSheet(sheet === "url" ? "none" : "url");
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[12px] font-medium"
        >
          <Link2 className="size-3.5" /> Link
        </button>
        {custom && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[12px] font-medium text-stone hover:text-ink"
            title="Voltar à imagem original"
          >
            <RotateCcw className="size-3.5" /> Original
          </button>
        )}
        {custom && (
          <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[12px] font-medium text-red-700">
            <Trash2 className="size-3.5" /> Remover
          </button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone">{hint}</p>}

      {sheet === "gallery" && (
        <div className="mt-2 rounded-2xl border border-ink/10 bg-white p-2">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-[11.5px] font-semibold text-stone">Fotos do modelo — toque para usar</span>
            <button onClick={() => setSheet("none")} className="rounded-full p-1 hover:bg-paper">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-4">
            {suggestions.map((s, i) => (
              <button
                key={s + i}
                type="button"
                onClick={() => {
                  onChange(s === fallback ? undefined : s);
                  setSheet("none");
                }}
                className={`overflow-hidden rounded-lg ring-2 ${value === s ? "ring-ink" : "ring-transparent"}`}
              >
                <img src={imageUrl(s, 300)} alt="" className="aspect-square w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}

      {sheet === "url" && (
        <form
          className="mt-2 flex gap-1.5"
          onSubmit={e => {
            e.preventDefault();
            const v = url.trim();
            if (!/^https?:\/\//.test(v)) {
              toast.error("Cole um link que comece com https://");
              return;
            }
            onChange(v);
            setSheet("none");
          }}
        >
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." className="field h-10 flex-1 text-[13px]" autoFocus />
          <button className="rounded-full bg-ink px-3.5 text-[12.5px] font-semibold text-paper">Usar</button>
        </form>
      )}
    </div>
  );
}
