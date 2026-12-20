import type { Niche } from "@/data/types";
import { PALETTES } from "@/data/palettes";
import type { PaletteId } from "@/data/types";
import type { ImageResolver, OfferingContent, SectionToggle, SiteContent } from "@shared/siteContent";
import { formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ImagePicker, type AssetDraft } from "./ImagePicker";
import { Field, InlineInput, ListField, SectionCard, StringList, ToggleRow } from "./fields";

export type SetImage = (path: string, ref: string | undefined, asset?: AssetDraft) => void;

export interface DraftProps {
  d: SiteContent;
  update: (patch: Partial<SiteContent>) => void;
  niche: Niche;
  resolve: ImageResolver;
  setImage: SetImage;
  whatsapp: string;
  setWhatsapp: (v: string) => void;
  palette: PaletteId;
  setPalette: (v: PaletteId) => void;
  suggestions: string[];
}

export const SECTIONS: { key: SectionToggle; label: string }[] = [
  { key: "stats", label: "Números" },
  { key: "services", label: "Serviços" },
  { key: "offerings", label: "Valores / Produtos" },
  { key: "why", label: "Sobre (diferenciais)" },
  { key: "steps", label: "Como funciona" },
  { key: "gallery", label: "Galeria" },
  { key: "portfolio", label: "Portfólio" },
  { key: "testimonials", label: "Depoimentos" },
  { key: "faq", label: "Dúvidas frequentes" },
  { key: "cta", label: "Chamada final" },
];

export function GeneralPanel({ d, update, setImage, whatsapp, setWhatsapp, resolve }: DraftProps) {
  return (
    <>
      <SectionCard title="Marca e identidade" description="O nome aparece no topo do site, no rodapé e no título da aba do navegador.">
        <ImagePicker label="Logotipo (opcional)" value={d.logo} resolve={resolve} onChange={(ref, a) => setImage("logo", ref, a)} compact aspect="1/1" hint="Sem logotipo, usamos as iniciais do nome." />
        <Field label="Nome do negócio" value={d.brandName} onChange={v => update({ brandName: v })} maxLength={40} />
        <Field label="Slogan curto" value={d.slogan} onChange={v => update({ slogan: v })} maxLength={80} />
        <Field label="Resumo (texto institucional)" value={d.summary} onChange={v => update({ summary: v })} multiline maxLength={240} />
      </SectionCard>
      <SectionCard title="WhatsApp" description="Todos os botões do site abrem uma conversa com este número.">
        <Field
          label="Número com DDD"
          value={formatPhone(whatsapp)}
          onChange={v => setWhatsapp(v.replace(/\D/g, "").slice(0, 13))}
          placeholder="(11) 99999-9999"
          type="tel"
          hint="Digite só números. Usamos o código do Brasil (55) automaticamente."
        />
        <Field label="Mensagem inicial automática" value={d.whatsappMessage} onChange={v => update({ whatsappMessage: v })} multiline rows={2} maxLength={200} />
      </SectionCard>
      <SectionCard title="Google e redes" description="Aparecem quando seu link é compartilhado no WhatsApp, Instagram ou Google.">
        <Field label="Título para o Google" value={d.seoTitle} onChange={v => update({ seoTitle: v })} maxLength={60} placeholder={`${d.brandName} — ${d.slogan}`} hint="Deixe vazio para usar “Nome — Slogan”." />
        <Field label="Descrição para o Google" value={d.seoDescription} onChange={v => update({ seoDescription: v })} multiline rows={2} maxLength={160} />
      </SectionCard>
    </>
  );
}

export function HeroPanel({ d, update, setImage, resolve, suggestions }: DraftProps) {
  const h = d.hero ?? {};
  const setH = (patch: Partial<NonNullable<SiteContent["hero"]>>) => update({ hero: { ...h, ...patch } });
  return (
    <>
      <SectionCard title="Primeira tela" description="É a primeira coisa que o visitante vê. Seja direto e mostre o benefício.">
        <Field label="Linha pequena acima do título" value={h.eyebrow} onChange={v => setH({ eyebrow: v })} maxLength={50} />
        <Field label="Título principal" value={h.title} onChange={v => setH({ title: v })} multiline rows={2} maxLength={90} />
        <Field label="Palavra em destaque" value={h.highlight} onChange={v => setH({ highlight: v })} maxLength={40} hint="Esta palavra ganha destaque com a cor do site." />
        <Field label="Subtítulo" value={h.subtitle} onChange={v => setH({ subtitle: v })} multiline maxLength={220} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Botão principal" value={h.cta} onChange={v => setH({ cta: v })} maxLength={30} />
          <Field label="Botão secundário" value={h.secondaryCta} onChange={v => setH({ secondaryCta: v })} maxLength={30} />
        </div>
        <StringList label="Selos / diferenciais rápidos" items={h.badges ?? []} onChange={v => setH({ badges: v })} placeholder="Ex.: Atendimento 24h" max={5} />
      </SectionCard>
      <SectionCard title="Foto principal">
        <ImagePicker label="Imagem de destaque" value={h.image} fallback={undefined} resolve={resolve} suggestions={suggestions} onChange={(ref, a) => setImage("hero.image", ref, a)} hint="Sem foto personalizada usamos a do modelo." />
      </SectionCard>
    </>
  );
}

export function StatsPanel({ d, update }: DraftProps) {
  return (
    <SectionCard title="Números de destaque" description="Até 4 números curtos. Ex.: 10+ anos, 500+ clientes, 4,9 nota.">
      <ListField
        items={d.stats ?? []}
        onChange={stats => update({ stats })}
        max={4}
        newItem={() => ({ value: "", label: "" })}
        addLabel="Adicionar número"
        itemTitle={x => x.value || "Número"}
        render={(x, upd) => (
          <div className="grid gap-2.5 sm:grid-cols-[120px_1fr]">
            <InlineInput value={x.value} onChange={v => upd({ value: v })} placeholder="10+" />
            <InlineInput value={x.label} onChange={v => upd({ label: v })} placeholder="anos de experiência" />
          </div>
        )}
      />
    </SectionCard>
  );
}

export function ServicesPanel({ d, update }: DraftProps) {
  const sv: NonNullable<SiteContent["services"]> = d.services ?? {};
  const setS = (patch: Partial<NonNullable<SiteContent["services"]>>) => update({ services: { ...sv, ...patch } });
  return (
    <>
      <SectionCard title="Título da seção">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rótulo" value={sv.kicker} onChange={v => setS({ kicker: v })} maxLength={30} />
          <Field label="Título" value={sv.title} onChange={v => setS({ title: v })} maxLength={70} placeholder={`Serviços pensados para ${d.brandName}`} />
        </div>
      </SectionCard>
      <SectionCard title="Serviços" description="Explique cada serviço em uma frase objetiva.">
        <ListField
          items={sv.items ?? []}
          onChange={items => setS({ items })}
          max={8}
          min={1}
          newItem={() => ({ title: "", desc: "", meta: "" })}
          addLabel="Adicionar serviço"
          itemTitle={x => x.title || "Novo serviço"}
          render={(x, upd) => (
            <>
              <InlineInput value={x.title} onChange={v => upd({ title: v })} placeholder="Nome do serviço" />
              <textarea value={x.desc ?? ""} onChange={e => upd({ desc: e.target.value })} rows={2} placeholder="Descrição curta" className="field min-h-[64px] resize-y text-[13px]" />
              <InlineInput value={x.meta} onChange={v => upd({ meta: v })} placeholder="Detalhe opcional (ex.: a partir de R$ 120)" />
            </>
          )}
        />
      </SectionCard>
    </>
  );
}

export function OfferingsPanel({ d, update, niche }: DraftProps) {
  if (!niche.offerings) return <SectionCard title="Valores">Este modelo não possui seção de valores.</SectionCard>;
  const o: NonNullable<SiteContent["offerings"]> = d.offerings ?? {};
  const setO = (patch: Partial<NonNullable<SiteContent["offerings"]>>) => update({ offerings: { ...o, ...patch } });
  const kind = niche.offerings.variant === "menu" ? "produtos do cardápio" : "planos / preços";
  return (
    <>
      <SectionCard title="Título da seção">
        <Field label="Rótulo" value={o.kicker} onChange={v => setO({ kicker: v })} maxLength={30} />
        <Field label="Título" value={o.title} onChange={v => setO({ title: v })} maxLength={70} />
        <Field label="Subtítulo" value={o.subtitle} onChange={v => setO({ subtitle: v })} maxLength={160} />
      </SectionCard>
      <SectionCard title={kind.charAt(0).toUpperCase() + kind.slice(1)}>
        <ListField<OfferingContent>
          items={o.items ?? []}
          onChange={items => setO({ items })}
          max={14}
          min={1}
          newItem={() => ({ name: "", desc: "", price: "" })}
          addLabel="Adicionar item"
          itemTitle={x => x.name || "Novo item"}
          render={(x, upd) => (
            <>
              <div className="grid gap-2.5 sm:grid-cols-[1fr_110px]">
                <InlineInput value={x.name} onChange={v => upd({ name: v })} placeholder="Nome" />
                <InlineInput value={x.price} onChange={v => upd({ price: v })} placeholder="R$ 00" />
              </div>
              <textarea value={x.desc ?? ""} onChange={e => upd({ desc: e.target.value })} rows={2} placeholder="Descrição" className="field min-h-[56px] resize-y text-[13px]" />
              <div className="grid gap-2.5 sm:grid-cols-[110px_1fr]">
                <InlineInput value={x.period} onChange={v => upd({ period: v })} placeholder="/mês" />
                <InlineInput value={x.tag} onChange={v => upd({ tag: v })} placeholder="Selo (ex.: Mais pedido)" />
              </div>
              <label className="flex items-center gap-2 text-[12.5px] text-stone">
                <input type="checkbox" checked={!!x.highlight} onChange={e => upd({ highlight: e.target.checked })} className="accent-ink" /> Destacar este item
              </label>
            </>
          )}
        />
      </SectionCard>
    </>
  );
}

export function WhyPanel({ d, update, setImage, resolve, suggestions }: DraftProps) {
  const w: NonNullable<SiteContent["why"]> = d.why ?? {};
  const setW = (patch: Partial<NonNullable<SiteContent["why"]>>) => update({ why: { ...w, ...patch } });
  return (
    <>
      <SectionCard title="Sobre o negócio" description="Por que escolher você? Fale de história, diferenciais e cuidados.">
        <Field label="Rótulo" value={w.kicker} onChange={v => setW({ kicker: v })} maxLength={30} />
        <Field label="Título" value={w.title} onChange={v => setW({ title: v })} maxLength={80} />
        <Field label="Texto" value={w.text} onChange={v => setW({ text: v })} multiline rows={4} maxLength={400} />
        <StringList label="Diferenciais (com ✓)" items={w.points ?? []} onChange={v => setW({ points: v })} placeholder="Ex.: Equipe especializada" max={6} />
      </SectionCard>
      <SectionCard title="Foto da seção">
        <ImagePicker label="Imagem" value={w.image} resolve={resolve} suggestions={suggestions} onChange={(ref, a) => setImage("why.image", ref, a)} />
      </SectionCard>
    </>
  );
}

export function StepsPanel({ d, update }: DraftProps) {
  const st: NonNullable<SiteContent["steps"]> = d.steps ?? {};
  const setS = (patch: Partial<NonNullable<SiteContent["steps"]>>) => update({ steps: { ...st, ...patch } });
  return (
    <>
      <SectionCard title="Título da seção">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rótulo" value={st.kicker} onChange={v => setS({ kicker: v })} maxLength={30} />
          <Field label="Título" value={st.title} onChange={v => setS({ title: v })} maxLength={70} />
        </div>
      </SectionCard>
      <SectionCard title="Etapas" description="Como o cliente trabalha com você, passo a passo.">
        <ListField
          items={st.items ?? []}
          onChange={items => setS({ items })}
          max={5}
          min={1}
          newItem={() => ({ title: "", desc: "" })}
          addLabel="Adicionar etapa"
          itemTitle={x => x.title || "Nova etapa"}
          render={(x, upd) => (
            <>
              <InlineInput value={x.title} onChange={v => upd({ title: v })} placeholder="Ex.: Primeiro contato" />
              <textarea value={x.desc ?? ""} onChange={e => upd({ desc: e.target.value })} rows={2} placeholder="O que acontece nesta etapa" className="field min-h-[56px] resize-y text-[13px]" />
            </>
          )}
        />
      </SectionCard>
    </>
  );
}

export function GalleryPanel({ d, update, resolve, setImage, suggestions }: DraftProps) {
  const gallery = d.gallery ?? [];
  return (
    <SectionCard title="Galeria" description="Até 8 fotos do seu trabalho, espaço ou produtos. As imagens são otimizadas automaticamente.">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {gallery.map((g, i) => (
          <ImagePicker key={i} label={`Foto ${i + 1}`} value={g && (g.startsWith("@img:") || /^https?:/.test(g)) ? g : undefined} fallback={g} resolve={resolve} suggestions={suggestions} aspect="1/1" compact={false} onChange={(ref, a) => setImage(`gallery.${i}`, ref, a)} />
        ))}
        {gallery.length < 8 && (
          <button
            type="button"
            onClick={() => update({ gallery: [...gallery, ""] })}
            className="grid aspect-[16/10] place-items-center self-start rounded-2xl border-2 border-dashed border-ink/20 text-[12.5px] font-semibold text-stone hover:border-ink/40"
          >
            + Adicionar foto
          </button>
        )}
      </div>
      <p className="text-[12px] text-stone">Para remover uma foto, toque em “Remover” nela.</p>
    </SectionCard>
  );
}

export function PortfolioPanel({ d, update, resolve, setImage, suggestions }: DraftProps) {
  const p: NonNullable<SiteContent["portfolio"]> = d.portfolio ?? {};
  const setP = (patch: Partial<NonNullable<SiteContent["portfolio"]>>) => update({ portfolio: { ...p, ...patch } });
  const imgs = p.images ?? [];
  return (
    <>
      <SectionCard title="Título da seção">
        <Field label="Rótulo" value={p.kicker} onChange={v => setP({ kicker: v })} maxLength={30} />
        <Field label="Título" value={p.title} onChange={v => setP({ title: v })} maxLength={70} />
        <Field label="Texto" value={p.text} onChange={v => setP({ text: v })} multiline rows={2} maxLength={200} placeholder={`Uma seleção de entregas e bastidores da ${d.brandName}.`} />
      </SectionCard>
      <SectionCard title="Fotos extras" description="Somam-se às fotos do modelo (até 12 no total).">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {imgs.map((g, i) => (
            <ImagePicker key={i} label={`Extra ${i + 1}`} value={g} resolve={resolve} suggestions={suggestions} aspect="4/5" onChange={(ref, a) => setImage(`portfolio.images.${i}`, ref, a)} />
          ))}
          {imgs.length < 6 && (
            <button
              type="button"
              onClick={() => setP({ images: [...imgs, ""] })}
              className="grid aspect-[4/5] place-items-center self-start rounded-2xl border-2 border-dashed border-ink/20 text-[12.5px] font-semibold text-stone hover:border-ink/40"
            >
              + Foto
            </button>
          )}
        </div>
      </SectionCard>
    </>
  );
}

export function TestimonialsPanel({ d, update }: DraftProps) {
  const t: NonNullable<SiteContent["testimonials"]> = d.testimonials ?? {};
  const setT = (patch: Partial<NonNullable<SiteContent["testimonials"]>>) => update({ testimonials: { ...t, ...patch } });
  return (
    <>
      <SectionCard title="Título da seção">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rótulo" value={t.kicker} onChange={v => setT({ kicker: v })} maxLength={30} />
          <Field label="Título" value={t.title} onChange={v => setT({ title: v })} maxLength={60} />
        </div>
      </SectionCard>
      <SectionCard title="Depoimentos" description="Use avaliações reais de clientes. Nome + uma frase já faz diferença.">
        <ListField
          items={t.items ?? []}
          onChange={items => setT({ items })}
          max={8}
          min={1}
          newItem={() => ({ name: "", role: "", text: "" })}
          addLabel="Adicionar depoimento"
          itemTitle={x => x.name || "Novo depoimento"}
          render={(x, upd) => (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <InlineInput value={x.name} onChange={v => upd({ name: v })} placeholder="Nome" />
                <InlineInput value={x.role} onChange={v => upd({ role: v })} placeholder="Cidade ou tipo de cliente" />
              </div>
              <textarea value={x.text ?? ""} onChange={e => upd({ text: e.target.value })} rows={3} placeholder="O que o cliente disse" className="field min-h-[70px] resize-y text-[13px]" />
            </>
          )}
        />
      </SectionCard>
    </>
  );
}

export function FaqPanel({ d, update }: DraftProps) {
  const f: NonNullable<SiteContent["faq"]> = d.faq ?? {};
  const setF = (patch: Partial<NonNullable<SiteContent["faq"]>>) => update({ faq: { ...f, ...patch } });
  return (
    <>
      <SectionCard title="Título da seção">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rótulo" value={f.kicker} onChange={v => setF({ kicker: v })} maxLength={30} />
          <Field label="Título" value={f.title} onChange={v => setF({ title: v })} maxLength={60} />
        </div>
        <Field label="Texto de apoio" value={f.text} onChange={v => setF({ text: v })} multiline rows={2} maxLength={200} />
      </SectionCard>
      <SectionCard title="Perguntas e respostas">
        <ListField
          items={f.items ?? []}
          onChange={items => setF({ items })}
          max={10}
          min={1}
          newItem={() => ({ q: "", a: "" })}
          addLabel="Adicionar pergunta"
          itemTitle={x => x.q || "Nova pergunta"}
          render={(x, upd) => (
            <>
              <InlineInput value={x.q} onChange={v => upd({ q: v })} placeholder="Pergunta" />
              <textarea value={x.a ?? ""} onChange={e => upd({ a: e.target.value })} rows={3} placeholder="Resposta" className="field min-h-[70px] resize-y text-[13px]" />
            </>
          )}
        />
      </SectionCard>
    </>
  );
}

export function CtaPanel({ d, update }: DraftProps) {
  const c: NonNullable<SiteContent["cta"]> = d.cta ?? {};
  const setC = (patch: Partial<NonNullable<SiteContent["cta"]>>) => update({ cta: { ...c, ...patch } });
  return (
    <SectionCard title="Chamada final" description="Último convite antes do rodapé.">
      <Field label="Título" value={c.title} onChange={v => setC({ title: v })} maxLength={90} placeholder={`${d.brandName} está a uma mensagem de você`} hint="Vazio = usa o título com o nome do negócio." />
      <Field label="Texto" value={c.text} onChange={v => setC({ text: v })} multiline rows={2} maxLength={200} placeholder="Chame no WhatsApp e receba uma resposta personalizada em poucos minutos." />
      <Field label="Botão" value={c.button} onChange={v => setC({ button: v })} maxLength={40} placeholder="Agende no WhatsApp" />
    </SectionCard>
  );
}

export function ContactPanel({ d, update }: DraftProps) {
  const c: NonNullable<SiteContent["contact"]> = d.contact ?? {};
  const setC = (patch: Partial<NonNullable<SiteContent["contact"]>>) => update({ contact: { ...c, ...patch } });
  return (
    <>
      <SectionCard title="Endereço e atendimento">
        <Field label="Cidade" value={c.city} onChange={v => setC({ city: v })} />
        <Field label="Endereço completo" value={c.address} onChange={v => setC({ address: v })} />
        <Field label="Horário de atendimento" value={c.hours} onChange={v => setC({ hours: v })} />
        <Field label="Link do Google Maps" value={c.mapsUrl} onChange={v => setC({ mapsUrl: v })} placeholder="https://maps.app.goo.gl/..." />
      </SectionCard>
      <SectionCard title="Contatos extras" description="Opcional. Aparecem no rodapé do site.">
        <Field label="E-mail" value={c.email} onChange={v => setC({ email: v })} type="email" />
        <Field label="Instagram (sem @)" value={c.instagram} onChange={v => setC({ instagram: v.replace("@", "") })} />
        <Field label="Texto do rodapé" value={d.footerText} onChange={v => update({ footerText: v })} maxLength={90} />
      </SectionCard>
    </>
  );
}

export function AppearancePanel({ palette, setPalette, niche }: DraftProps) {
  return (
    <>
      <SectionCard title="Cor do site" description="Muda botões, destaques e detalhes em todas as seções.">
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-3">
          {PALETTES.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPalette(p.id)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-2xl border-2 p-2.5 text-left transition",
                p.id === palette ? "border-ink shadow-md" : "border-transparent hover:border-ink/20",
              )}
            >
              <span className="h-12 w-full rounded-xl ring-1 ring-black/5" style={{ background: `linear-gradient(135deg, ${p.swatch}, ${p.deep})` }} />
              <span className="flex w-full items-center justify-between text-[12px] font-semibold">
                {p.label}
                {p.id === palette && <span className="size-2 rounded-full bg-ink" />}
              </span>
            </button>
          ))}
        </div>
        <p className="text-[12px] text-stone">
          Modelo original: <strong className="text-ink">{PALETTES.find(p => p.id === niche.defaultColor)?.label}</strong>.
        </p>
      </SectionCard>
    </>
  );
}

export function VisibilityPanel({ d, update, niche }: DraftProps) {
  const hide = d.hide ?? {};
  const toggle = (k: SectionToggle, v: boolean) => update({ hide: { ...hide, [k]: v } });
  return (
    <SectionCard title="Seções visíveis" description="Desative o que você não usa no seu negócio. O menu do site se ajusta automaticamente.">
      <div className="grid gap-2">
        {SECTIONS.filter(s => s.key !== "offerings" || !!niche.offerings).map(s => (
          <ToggleRow key={s.key} label={s.label} checked={!hide[s.key]} onChange={v => toggle(s.key, !v)} />
        ))}
      </div>
    </SectionCard>
  );
}
