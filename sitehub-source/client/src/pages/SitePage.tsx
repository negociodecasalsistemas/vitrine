import { useEffect } from "react";
import { Link, useParams } from "wouter";
import { Loader2, Settings2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById, type Palette } from "@/data/palettes";
import DemoSite from "@/components/demo/DemoSite";
import NotFound from "./NotFound";

export default function SitePage() {
  const { id = "" } = useParams<{ id: string }>();
  const query = trpc.sites.get.useQuery({ id }, { retry: false, refetchOnWindowFocus: false });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const niche = query.data ? nicheBySlug(query.data.nicheSlug) : undefined;
  useEffect(() => {
    if (niche) document.title = niche.brand.name;
  }, [niche]);

  if (query.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  }
  if (query.error || !query.data || !niche) return <NotFound />;

  const site = query.data;
  const palette: Palette = paletteById(isPaletteId(site.palette) ? site.palette : niche.defaultColor);

  return (
    <div className="relative min-h-screen">
      <DemoSite niche={niche} palette={palette} whatsapp={site.whatsapp || undefined} content={site.content} />

      {/* Painel exclusivo — aparece apenas para a conta que comprou */}
      {site.isOwner && (
        <div className="fixed bottom-4 left-4 z-[70] flex items-center gap-2 rounded-full bg-white/95 p-1.5 pl-3.5 shadow-xl shadow-black/20 ring-1 ring-black/10 backdrop-blur">
          <span className="hidden text-[12px] font-medium text-stone sm:inline">Só você vê este botão</span>
          <Link
            href={`/painel/${site.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-semibold text-paper transition hover:scale-[1.03] hover:bg-ink/90"
          >
            <Settings2 className="size-4" />
            Administrador
          </Link>
        </div>
      )}
    </div>
  );
}
