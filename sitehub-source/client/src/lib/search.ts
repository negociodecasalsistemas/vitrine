import type { CategoryId, Niche } from "@/data/types";
import { CATEGORIES } from "@/data/categories";

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "de", "do", "da", "dos", "das", "e", "para", "pra", "com", "sem", "em", "no", "na",
  "meu", "minha", "seu", "sua", "site", "sites", "pagina", "paginas", "loja", "negocio", "empresa", "marca", "modelo",
  "preciso", "quero", "encontrar", "buscar", "busco", "procuro", "procurando", "gostaria", "tenho", "abrir", "criar",
  "fazer", "que", "sobre", "cliente", "clientes", "melhor", "ideal", "tipo", "web", "digital", "servico", "servicos",
  "profissional", "online", "estou", "estao", "eu", "me", "nós", "nos",
]);

/** Expansões de intenção: quando a pessoa usa a palavra X, também considerar os termos Y. */
const SYNONYMS: Record<string, string[]> = {
  dente: ["odontologica", "dentista"],
  dentes: ["odontologica", "dentista"],
  boca: ["odontologica"],
  sorriso: ["odontologica", "estetica"],
  aparelho: ["odontologica", "assistencia"],
  celular: ["assistencia"],
  iphone: ["assistencia"],
  notebook: ["assistencia"],
  computador: ["assistencia"],
  eletronico: ["assistencia"],
  eletronicos: ["assistencia"],
  tv: ["assistencia"],
  cabelo: ["salao"],
  cabelos: ["salao"],
  corte: ["barbearia", "salao"],
  unha: ["salao", "estetica"],
  unhas: ["salao", "estetica"],
  maquiagem: ["salao", "estetica"],
  pele: ["estetica"],
  beleza: ["salao", "estetica"],
  estetica: ["estetica"],
  maquiador: ["estetica", "salao"],
  academia: ["academia"],
  ginastica: ["academia", "personal"],
  treino: ["academia", "personal"],
  fitness: ["academia", "personal"],
  musculo: ["academia", "personal"],
  personal: ["personal"],
  carro: ["oficina", "autoescola", "lava"],
  automovel: ["oficina", "autoescola"],
  veiculo: ["oficina", "autoescola"],
  oficina: ["oficina"],
  mecanico: ["oficina"],
  manutencao: ["oficina", "ar", "limpeza", "encanador", "eletricista"],
  animal: ["veterinaria", "petshop"],
  animais: ["veterinaria", "petshop"],
  cachorro: ["veterinaria", "petshop"],
  gato: ["veterinaria", "petshop"],
  pet: ["petshop", "veterinaria"],
  bicho: ["veterinaria", "petshop"],
  advogado: ["advogado"],
  advogada: ["advogado"],
  processo: ["advogado"],
  lei: ["advogado"],
  justica: ["advogado"],
  inss: ["advogado"],
  aposentadoria: ["advogado"],
  divorcio: ["advogado", "psicologo"],
  pensao: ["advogado"],
  trabalho: ["advogado"],
  comida: ["restaurante"],
  hamburguer: ["restaurante"],
  pizza: ["restaurante"],
  almoco: ["restaurante"],
  jantar: ["restaurante"],
  cafe: ["restaurante"],
  lanche: ["restaurante"],
  delivery: ["restaurante", "petshop"],
  entrega: ["restaurante", "marcenaria"],
  casa: ["imobiliaria", "construtora", "arquiteto", "limpeza"],
  apartamento: ["imobiliaria", "corretor"],
  aluguel: ["imobiliaria", "corretor"],
  alugar: ["imobiliaria", "corretor"],
  vender: ["imobiliaria", "corretor"],
  venda: ["imobiliaria", "corretor"],
  roupa: ["moda", "vestuario"],
  roupas: ["moda", "vestuario"],
  vestido: ["moda", "roupas"],
  camisa: ["moda", "roupas"],
  calca: ["moda", "roupas"],
  boutique: ["moda", "loja"],
  fashion: ["moda"],
  comprar: ["moda", "vendas"],
  ecommerce: ["moda", "vendas"],
  ecomerce: ["moda", "vendas"],
  imovel: ["imobiliaria", "corretor"],
  imoveis: ["imobiliaria", "corretor"],
  terreno: ["imobiliaria", "corretor"],
  arquitetura: ["arquiteto"],
  projeto: ["arquiteto", "construtora"],
  reforma: ["construtora", "marcenaria", "vidracaria", "eletricista", "encanador", "arquiteto"],
  obra: ["construtora", "marcenaria"],
  movel: ["marcenaria"],
  moveis: ["marcenaria"],
  madeira: ["marcenaria"],
  marceneiro: ["marcenaria"],
  vidro: ["vidracaria"],
  espelho: ["vidracaria"],
  janela: ["vidracaria"],
  frio: ["ar"],
  calor: ["ar"],
  climatizacao: ["ar"],
  refrigerao: ["ar"],
  faxina: ["limpeza"],
  limpeza: ["limpeza"],
  diarista: ["limpeza"],
  pragas: ["dedetizadora"],
  cupim: ["dedetizadora"],
  barata: ["dedetizadora"],
  ratos: ["dedetizadora"],
  energia: ["eletricista"],
  eletrico: ["eletricista"],
  chuveiro: ["eletricista", "encanador"],
  tomada: ["eletricista"],
  luz: ["eletricista"],
  vazamento: ["encanador"],
  cano: ["encanador"],
  entupimento: ["encanador"],
  entupido: ["encanador"],
  agua: ["encanador"],
  hidraulica: ["encanador"],
  ensaio: ["fotografo"],
  fotos: ["fotografo"],
  foto: ["fotografo"],
  casamento: ["fotografo", "buffet"],
  evento: ["fotografo", "buffet"],
  festa: ["buffet"],
  aniversario: ["buffet"],
  buffet: ["buffet"],
  terapia: ["psicologo"],
  psicologia: ["psicologo"],
  ansiedade: ["psicologo"],
  depressao: ["psicologo"],
  emocional: ["psicologo"],
  mente: ["psicologo"],
  dieta: ["nutricionista"],
  emagrecer: ["nutricionista", "academia", "personal"],
  emagrecimento: ["nutricionista", "personal", "academia"],
  nutricao: ["nutricionista"],
  alimentacao: ["nutricionista"],
  contador: ["contador"],
  contabilidade: ["contador"],
  imposto: ["contador"],
  mei: ["contador"],
  cnpj: ["contador"],
  inglês: ["idiomas"],
  ingles: ["idiomas"],
  espanhol: ["idiomas"],
  idioma: ["idiomas"],
  curso: ["idiomas"],
  escola: ["idiomas", "autoescola"],
  cnh: ["autoescola"],
  habilitacao: ["autoescola"],
  direcao: ["autoescola"],
  moto: ["autoescola"],
  motorista: ["autoescola"],
  estacionamento: ["autoescola"],
};

const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[b.length];
};

const stem = (w: string) => (w.length > 4 ? w.replace(/(oes|aes|es|s)$/, "") : w);

interface IndexedTerm {
  text: string;
  stem: string;
  weight: number;
}

export interface IndexedNiche {
  niche: Niche;
  terms: IndexedTerm[];
}

function termsOf(n: Niche): IndexedTerm[] {
  const out: IndexedTerm[] = [];
  const add = (text: string, weight: number) => {
    normalize(text)
      .split(/[\s-]+/)
      .filter(Boolean)
      .forEach(w => out.push({ text: w, stem: stem(w), weight }));
  };
  add(n.name, 5);
  add(n.shortName, 5);
  add(n.slug.replace(/-/g, " "), 4);
  const cat = CATEGORIES.find(c => c.id === n.category);
  if (cat) add(cat.label, 3);
  n.keywords.forEach(k => add(k, 3.5));
  add(n.summary, 1);
  n.services.forEach(s => add(s.title, 1.5));
  n.offerings?.items.forEach(o => add(o.name, 1.2));
  return out;
}

let cache: { niches: Niche[]; index: IndexedNiche[] } | null = null;

function getIndex(niches: Niche[]): IndexedNiche[] {
  if (cache && cache.niches === niches) return cache.index;
  const index = niches.map(niche => ({ niche, terms: termsOf(niche) }));
  cache = { niches, index };
  return index;
}

export interface SearchResult {
  niche: Niche;
  score: number;
  /** termos normalizados que a pessoa digitou e geraram resultado (para destaque) */
  matched: string[];
}

export function tokenize(query: string): string[] {
  return normalize(query)
    .split(" ")
    .filter(w => w.length > 1 && !STOPWORDS.has(w));
}

export function searchNiches(niches: Niche[], query: string): SearchResult[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return niches.map(niche => ({ niche, score: 0, matched: [] }));
  const index = getIndex(niches);

  const expansionsFor = (raw: string) => {
    const t = stem(raw);
    const set = new Set<string>([raw, t]);
    (SYNONYMS[raw] ?? SYNONYMS[t] ?? []).forEach(s => set.add(s));
    return Array.from(set);
  };

  const strictScore = (terms: IndexedTerm[], exps: string[]) => {
    let best = 0;
    let bestText = "";
    for (const term of terms) {
      let s = 0;
      for (const e of exps) {
        const eStem = stem(e);
        if (term.text === e || term.stem === eStem) s = Math.max(s, 3);
        else if (term.text.startsWith(e)) s = Math.max(s, 2);
        else if (term.text.includes(e)) s = Math.max(s, 1.2);
      }
      if (s > 0 && s * term.weight > best) {
        best = s * term.weight;
        bestText = term.text;
      }
    }
    return { best, bestText };
  };

  // Tolerância a erros de digitação só entra em cena quando o termo não
  // encontra nada de forma estrita em nenhum modelo (evita falsos positivos).
  const fuzzyScore = (terms: IndexedTerm[], exps: string[]) => {
    let best = 0;
    let bestText = "";
    for (const term of terms) {
      for (const e of exps) {
        if (e.length < 4 || term.text.length < 4) continue;
        if (e.slice(0, 2) !== term.text.slice(0, 2)) continue;
        if (levenshtein(e, term.text) <= 1) {
          const w = 1.6 * term.weight;
          if (w > best) {
            best = w;
            bestText = term.text;
          }
        }
      }
    }
    return { best, bestText };
  };

  const perNiche = tokens.map(raw => {
    const exps = expansionsFor(raw);
    const strict = index.map(({ terms }) => strictScore(terms, exps));
    const anyStrict = strict.some(r => r.best > 0);
    return index.map(({ terms }, i) => (anyStrict ? strict[i] : fuzzyScore(terms, exps)));
  });

  const results: SearchResult[] = [];
  const collect = (requireAll: boolean) => {
    const out: SearchResult[] = [];
    index.forEach(({ niche }, i) => {
      let total = 0;
      const matched: string[] = [];
      for (const scores of perNiche) {
        if (scores[i].best === 0) {
          if (requireAll) return;
          continue;
        }
        total += scores[i].best;
        matched.push(scores[i].bestText);
      }
      if (total > 0) out.push({ niche, score: total, matched });
    });
    return out;
  };
  results.push(...collect(true));
  // Se a frase inteira não encontrar nada, considera os termos que fazem sentido.
  if (results.length === 0 && tokens.length > 1) results.push(...collect(false));
  return results.sort((a, b) => b.score - a.score);
}

export const POPULAR_SEARCHES = ["dentista", "barbearia", "pet shop", "restaurante", "advogado", "academia", "mecânico", "estética"];
