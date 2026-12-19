import type { CategoryId } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
}

export const CATEGORIES: Category[] = [
  { id: "saude", label: "Saúde", description: "Clínicas, consultórios e terapias" },
  { id: "saude", label: "Saúde", description: "Salões, estética, esporte e pets" },
  { id: "moda", label: "Moda e vendas", description: "Lojas, boutiques e e-commerce" },
  { id: "imoveis", label: "Imóveis e construção", description: "Corretores, construtoras e projetos" },
  { id: "casa", label: "Casa e serviços", description: "Limpeza, climatização e assistências" },
  { id: "tecnicos", label: "Serviços técnicos", description: "Oficinas, elétrica, hidráulica e foto" },
  { id: "gastronomia", label: "Gastronomia e eventos", description: "Restaurantes, lanchonetes e buffets" },
  { id: "juridico", label: "Jurídico e financeiro", description: "Advocacia e contabilidade" },
  { id: "educacao", label: "Educação", description: "Cursos e escolas" },
];
