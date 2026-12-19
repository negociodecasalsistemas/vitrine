import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Check, Copy, ExternalLink, Link2, Loader2, Lock, Paintbrush, Rocket, Settings2, UserCheck, Wallet, MessageCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { nicheBySlug } from "@/data/niches";
import { getSettings, whatsappLink } from "@/config";
import { isPaletteId, paletteById } from "@/data/palettes";
import { Wordmark } from "@/components/Brand";
import { sitePath } from "@/lib/siteRoutes";
import NotFound from "./NotFound";

export default function Pedido() {
  const { id = "" } = useParams<{ id: string }>();
  const settings = getSettings();
  const { user } = useAuth();
  const query = trpc.sites.get.useQuery({ id }, { retry: false });
  const [copied, setCopied] = useState(false);
  const niche = query.data ? nicheBySlug(query.data.nicheSlug) : undefined;
  const pal = niche ? paletteById(isPaletteId(query.data!.palette) ? query.data!.palette : niche.defaultColor) : null;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Pedido recebido";
  }, []);

  if (query.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <Loader2 className="size-7 animate-spin text-stone" />
      </div>
    );
  }
  if (query.error || !query.data || !niche || !pal) return <NotFound />;

  const site = query.data;
  const firstName = (user?.name || user?.email || "").split(/[@ ]/)[0];
  const link = `${window.location.origin}/s/${site.id}`;
  const personalized = site.content && Object.keys(site.content as object).length > 0;
  const support = whatsappLink(`Olá! Acabei de comprar o site ${niche.name} (pedido ${site.id}). Gostaria de ajuda com a personalização.`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const steps = [
    { icon: Wallet, title: "Pagamento", desc: "Confirmado", state: "done" },
    { icon: UserCheck, title: "Conta conectada", desc: "Seu acesso garantido", state: "done" },
    { icon: Paintbrush, title: "Personalização", desc: personalized ? "Feita por você" : "Edite no painel", state: personalized ? "done" : "active" },
    { icon: Rocket, title: "Site no ar", desc: "Link exclusivo pronto", state: "done" },
  ] as const;

  return (
    <div className="min-h-screen bg-paper paper-grid">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5">
          <Wordmark />
          <Link href="/" className="inline-flex items-center gap-2 text-[14px] font-medium text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Vitrine
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-5 py-14 sm:py-20">
        <div className="animate-fade-up">
          <span className="grid size-14 place-items-center rounded-2xl bg-lime text-ink">
            <Check className="size-7" strokeWidth={2.5} />
          </span>
          <h1 className="mt-7 font-display text-[52px] leading-[0.98] sm:text-[68px]">
            Pedido recebido{firstName ? <>, <em>{firstName}</em></> : null}.
          </h1>
          <p className="mt-4 max-w-xl text-[17px] text-stone">
            Seu site {niche.shortName.toLowerCase()} está no ar na cor <strong className="text-ink">{pal.label}</strong>, vinculado à sua conta. Este é o seu link exclusivo.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          {/* Link exclusivo */}
          <section className="relative overflow-hidden rounded-[28px] bg-ink p-8 text-paper sm:p-10">
            <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border-[36px] border-lime/15" />
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-paper/50">
              <Lock className="size-3.5" /> Área exclusiva do cliente
            </div>
            <h2 className="mt-4 font-display text-[36px] leading-tight">Seu link exclusivo</h2>
            <div className="mt-6 flex items-center gap-2 truncate rounded-2xl bg-white/10 px-4 py-3.5 font-mono text-[13.5px] text-paper/90">
              <Link2 className="size-4 shrink-0 opacity-60" /> <span className="truncate">{link}</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-[15px] font-semibold text-ink">
                Abrir meu site <ExternalLink className="size-4" />
              </a>
              {site.isOwner && (
                <Link href={`/painel/${site.id}`} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-semibold text-paper transition hover:bg-white/10">
                  <Settings2 className="size-4" /> Administrar
                </Link>
              )}
              <button onClick={copy} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-semibold text-paper transition hover:bg-white/10">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copiado" : "Copiar link"}
              </button>
            </div>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-paper/70">
              No seu site aparece um botão <strong className="text-paper">Administrador</strong> apenas quando você está logado. Por ele você edita textos, serviços, imagens e a cor.
            </p>
          </section>

          {/* Resumo */}
          <section className="rounded-[28px] border border-ink/10 bg-white p-8">
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-stone">Resumo do pedido</div>
            <div className="mt-5 flex items-center justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <div className="text-[17px] font-semibold">{niche.name}</div>
                <div className="mt-1 text-[13.5px] text-stone">Modelo {niche.shortName} · WhatsApp {site.whatsapp}</div>
              </div>
              <span className="size-9 rounded-full ring-1 ring-black/10" style={{ background: pal.swatch }} />
            </div>
            <div className="mt-5 flex items-end justify-between">
              <span className="text-[14px] text-stone">Total</span>
              <span className="font-display text-[36px] leading-none">{settings.price}</span>
            </div>
            <a
              href={support}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-ink/15 px-5 py-3.5 text-[14.5px] font-semibold transition hover:bg-paper"
            >
              <MessageCircle className="size-4" /> Falar com o suporte
            </a>
          </section>
        </div>

        {/* Etapas */}
        <section className="mt-5 rounded-[28px] border border-ink/10 bg-white p-8 sm:p-10">
          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-stone">Acompanhe seu pedido</div>
          <ol className="mt-7 grid gap-6 sm:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="relative">
                <div
                  className={`grid size-12 place-items-center rounded-2xl ${
                    s.state === "done" ? "bg-ink text-paper" : s.state === "active" ? "bg-lime text-ink" : "bg-paper text-stone ring-1 ring-ink/10"
                  }`}
                >
                  {s.state === "done" ? <Check className="size-5" /> : <s.icon className="size-5" />}
                </div>
                <div className="mt-4 text-[15px] font-semibold">
                  {i + 1}. {s.title}
                </div>
                <div className="mt-1 text-[13.5px] text-stone">{s.desc}</div>
                {s.state === "active" && <span className="mt-3 block h-1 w-16 overflow-hidden rounded-full bg-ink/10"><span className="block h-full w-1/2 animate-pulse rounded-full bg-ink" /></span>}
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="rounded-full border border-ink/15 bg-white px-5 py-3 text-[14px] font-semibold">
            Ver outros modelos
          </Link>
          <Link href={`${sitePath(niche.slug)}?cor=${pal.id}`} className="rounded-full px-5 py-3 text-[14px] font-medium text-stone hover:text-ink">
            Rever demonstração
          </Link>
        </div>
      </main>
    </div>
  );
}
