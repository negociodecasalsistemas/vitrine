import type { Niche } from "../types";
import { odontologica } from "./odontologica";
import { healthNiches } from "./health";
import { beautyNiches } from "./beauty";
import { imoveisNiches } from "./imoveis";
import { casaNiches } from "./casa";
import { tecnicosNiches } from "./tecnicos";
import { negociosNiches } from "./negocios";
import { lojaDeRoupas } from "./moda";
import { canonicalSlugFor } from "@/lib/siteRoutes";

const bySlug = (list: Niche[]) => (slug: string) => {
  const found = list.find(n => n.slug === slug);
  if (!found) throw new Error(`Nicho não encontrado: ${slug}`);
  return found;
};

const all = [...healthNiches, ...beautyNiches, lojaDeRoupas, ...imoveisNiches, ...casaNiches, ...tecnicosNiches, ...negociosNiches, odontologica];
const get = bySlug(all);

/** Ordem exibida na vitrine (mesma ordem do catálogo original). */
export const NICHES: Niche[] = [
  odontologica,
  get("clinicas-de-estetica"),
  get("imobiliarias"),
  get("saloes-de-beleza"),
  get("barbearias"),
  lojaDeRoupas,
  get("oficinas-mecanicas"),
  get("clinicas-veterinarias"),
  get("advogados-e-escritorios-juridicos"),
  get("academias"),
  get("restaurantes-e-lanchonetes"),
  get("corretores-de-imoveis"),
  get("psicologos"),
  get("empresas-de-ar-condicionado"),
  get("fotografos"),
  get("pet-shops"),
  get("construtoras"),
  get("empresas-de-limpeza"),
  get("nutricionistas"),
  get("arquitetos"),
  get("assistencias-tecnicas"),
  get("contadores"),
  get("buffets-e-espacos-para-festas"),
  get("escolas-de-idiomas"),
  get("marcenarias"),
  get("vidracarias"),
  get("dedetizadoras"),
  get("eletricistas"),
  get("encanadores"),
  get("personal-trainers"),
  get("auto-escolas"),
];

export const nicheBySlug = (slug: string) => NICHES.find(n => n.slug === canonicalSlugFor(slug));
