import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Eye, Smartphone } from "lucide-react";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import type { PaletteId } from "@/data/types";
import DemoSite from "@/components/demo/DemoSite";
import PalettePicker from "@/components/PalettePicker";
import BuyDialog from "@/components/BuyDialog";
import { Wordmark } from "@/components/Brand";
import { usePublicConfig } from "@/contexts/PublicConfigContext";
import NotFound from "./NotFound";

export default function Demo() {
  const { slug = "", productId } = useParams<{ slug: string; productId?: string }>();
  const niche = nicheBySlug(slug);
  const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const corParam = search.get("cor");
  const [color, setColor] = useState<PaletteId>(niche ? (isPaletteId(corParam) ? corParam : niche.defaultColor) : "azul");
  const [buyOpen, setBuyOpen] = useState(() => search.get("comprar") === "1");
  const { priceLabel } = usePublicConfig();
  const price = `${priceLabel}/mês`;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = niche ? `${niche.name} — demonstração` : "Modelo não encontrado";
  }, [niche, productId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("cor", color);
    window.history.replaceState(null, "", url.toString());
  }, [color]);

  if (!niche) return <NotFound />;
  const pal = paletteById(color);

  return (
    <div className="min-h-screen bg-paper">
      {/* Barra de demonstração */}
      <div className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full px-2 py-1.5 text-[14px] font-medium transition hover:bg-ink/5">
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Voltar à vitrine</span>
          </Link>
          <div className="hidden h-6 w-px bg-ink/10 sm:block" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone">
              <Eye className="size-3.5" /> <span className="hidden xl:inline">Demonstração</span> ao vivo
            </div>
            <div className="truncate text-[15px] font-semibold leading-tight">{niche.name}</div>
          </div>
          <div className="hidden min-w-0 max-w-[600px] overflow-hidden md:block">
            <PalettePicker value={color} onChange={setColor} showLabels={false} />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden font-display text-[24px] leading-none lg:inline">{price}</span>
            <button
              onClick={() => setBuyOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] font-semibold text-paper transition hover:bg-ink/85"
            >
              Quero este site
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 overflow-x-auto border-t border-ink/5 px-4 py-2.5 md:hidden">
          <span className="shrink-0 text-[12px] font-semibold text-stone">Cor:</span>
          <PalettePicker value={color} onChange={setColor} size="sm" showLabels />
        </div>
      </div>

      {/* O site em si */}
      <div className="pt-16 md:pt-16 max-md:pt-[104px]">
        <DemoSite niche={niche} palette={pal} productId={productId} />
      </div>

      {/* CTA fixo mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-ink/10 bg-paper/95 p-3 backdrop-blur md:hidden">
        <span className="font-display text-[24px] leading-none">{price}</span>
        <button
          onClick={() => setBuyOpen(true)}
          className="flex-1 rounded-full bg-ink py-3 text-[14.5px] font-semibold text-paper"
        >
          Quero este site
        </button>
      </div>

      {/* Rodapé da vitrine, abaixo da demonstração */}
      <div className="border-t border-ink/10 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-6 px-6 py-12 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Wordmark />
            <p className="mt-2 max-w-md text-[15px] text-stone">
              Gostou do modelo {niche.shortName.toLowerCase()}? Escolha a cor, finalize a compra e receba o seu link exclusivo.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-ink/10 px-4 py-2.5 text-[13px] text-stone lg:inline-flex">
              <Smartphone className="size-4" /> 100% responsivo
            </span>
            <Link href="/" className="rounded-full border border-ink/15 px-5 py-2.5 text-[14px] font-semibold">
              Ver outros modelos
            </Link>
            <button onClick={() => setBuyOpen(true)} className="rounded-full bg-lime px-5 py-2.5 text-[14px] font-semibold text-ink">
              Quero este site
            </button>
          </div>
        </div>
      </div>

      <BuyDialog niche={niche} color={color} onColor={setColor} open={buyOpen} onOpenChange={setBuyOpen} />
    </div>
  );
}
