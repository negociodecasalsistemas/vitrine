const SHORT_SLUGS: Record<string, string> = {
  "clinicas-odontologicas": "odontologia",
  "clinicas-de-estetica": "estetica",
  imobiliarias: "imobiliaria",
  "saloes-de-beleza": "salao",
  barbearias: "barbearia",
  "loja-de-roupas": "moda",
  "oficinas-mecanicas": "oficina",
  "clinicas-veterinarias": "veterinaria",
  "advogados-e-escritorios-juridicos": "juridico",
  academias: "academia",
  "restaurantes-e-lanchonetes": "restaurante",
  "corretores-de-imoveis": "corretor",
  psicologos: "psicologia",
  "empresas-de-ar-condicionado": "ar-condicionado",
  fotografos: "fotografo",
  "pet-shops": "petshop",
  construtoras: "construtora",
  "empresas-de-limpeza": "limpeza",
  nutricionistas: "nutricionista",
  arquitetos: "arquiteto",
  "assistencias-tecnicas": "assistencia",
  contadores: "contador",
  "buffets-e-espacos-para-festas": "buffet",
  "escolas-de-idiomas": "idiomas",
  marcenarias: "marcenaria",
  vidracarias: "vidracaria",
  dedetizadoras: "dedetizadora",
  eletricistas: "eletricista",
  encanadores: "encanador",
  "personal-trainers": "personal",
  "auto-escolas": "autoescola",
};

export function shortSlugFor(slug: string) {
  return SHORT_SLUGS[slug] ?? slug;
}

export function sitePath(slug: string, suffix = "") {
  return `/${shortSlugFor(slug)}${suffix}`;
}

export function canonicalSlugFor(value: string) {
  return Object.entries(SHORT_SLUGS).find(([, short]) => short === value)?.[0] ?? value;
}
