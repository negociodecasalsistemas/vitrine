import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowLeft, ArrowUpRight, ExternalLink, LayoutDashboard, Loader2, LogOut, Pencil, ShoppingBag } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { goLogin } from "@/lib/login";
import { nicheBySlug } from "@/data/niches";
import { isPaletteId, paletteById } from "@/data/palettes";
import DemoThumb from "@/components/DemoThumb";
import { Wordmark } from "@/components/Brand";
import type { SiteContent } from "@shared/siteContent";

export default function Painel() {
  const { user, loading, logout } = useAuth();
  const mine = trpc.sites.mine.useQuery(undefined, { enabled: !!user, retry: false });

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Meus sites";
  }, []);

  return (
    <div className="min-h-screen bg-paper paper-grid">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5">
          <Link href="/">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">
            {user && (
              <>
                <span className="hidden max-w-[220px] truncate text-[14px] text-stone sm:inline">{user.name || user.email}</span>
                <button
                  onClick={() => logout()}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-4 py-2 text-[13.5px] font-medium transition hover:bg-ink/5"
                >
                  <LogOut className="size-4" /> Sair
                </button>
              </>
            )}
            <Link href="/" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-medium text-stone hover:text-ink">
              <ArrowLeft className="size-4" /> Vitrine
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-14 sm:py-20">
        {loading ? (
          <div className="grid min-h-[40vh] place-items-center">
            <Loader2 className="size-7 animate-spin text-stone" />
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-lg text-center animate-fade-up">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink text-paper">
              <LayoutDashboard className="size-6" />
            </span>
            <h1 className="mt-6 font-display text-[44px] leading-none">Seus sites, só para você</h1>
            <p className="mt-4 text-[16px] text-stone">
              Entre na conta que usou na compra para acessar o painel e editar os seus sites.
            </p>
            <button
              onClick={() => goLogin("/painel")}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-paper transition hover:bg-ink/85"
            >
              Entrar <ArrowUpRight className="size-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3 animate-fade-up sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-stone">Painel do cliente</span>
                <h1 className="mt-3 font-display text-[48px] leading-none sm:text-[60px]">
                  Meus <em>sites</em>
                </h1>
              </div>
              <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-5 py-3 text-[14px] font-semibold">
                <ShoppingBag className="size-4" /> Comprar outro modelo
              </Link>
            </div>

            {mine.isLoading ? (
              <div className="grid min-h-[30vh] place-items-center">
                <Loader2 className="size-6 animate-spin text-stone" />
              </div>
            ) : !mine.data?.length ? (
              <div className="mt-12 rounded-[28px] border border-dashed border-ink/15 bg-white p-10 text-center">
                <p className="text-[16px] text-stone">Você ainda não tem sites. Escolha um modelo na vitrine para começar.</p>
              </div>
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {mine.data.map((site, i) => {
                  const niche = nicheBySlug(site.nicheSlug);
                  if (!niche) return null;
                  const palette = paletteById(isPaletteId(site.palette) ? site.palette : niche.defaultColor);
                  const edited = site.content && Object.keys(site.content as object).length > 0;
                  return (
                    <article key={site.id} className="group overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                      <div className="relative aspect-[4/3] overflow-hidden border-b border-ink/5 bg-paper">
                        <DemoThumb niche={niche} palette={palette} content={site.content as SiteContent} whatsapp={site.whatsapp} offset={i} className="pointer-events-none h-full" />
                      </div>
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="truncate text-[17px] font-semibold">{niche.brand.name}</h2>
                            <p className="mt-0.5 text-[13px] text-stone">{niche.name}</p>
                          </div>
                          <span className="flex items-center gap-1.5 text-[12px] font-medium text-stone">
                            <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: palette.swatch }} />
                            {palette.label}
                          </span>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Link
                            href={`/painel/${site.id}`}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-paper transition hover:bg-ink/85"
                          >
                            <Pencil className="size-3.5" /> Editar site
                          </Link>
                          <a
                            href={`/s/${site.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 text-[13.5px] font-semibold transition hover:bg-paper"
                          >
                            <ExternalLink className="size-3.5" /> Abrir
                          </a>
                        </div>
                        <p className="mt-3 text-[12px] text-stone">{edited ? "Personalizado" : "Modelo original"} · /s/{site.id}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
