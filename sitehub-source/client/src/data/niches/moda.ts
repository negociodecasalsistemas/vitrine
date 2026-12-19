import type { Niche } from "../types";

export const lojaDeRoupas: Niche = {
  slug: "loja-de-roupas",
  name: "Lojas de roupas",
  shortName: "Loja de roupas",
  category: "moda",
  keywords: ["loja", "roupas", "moda", "vestuário", "vestido", "camisa", "calça", "look", "fashion", "boutique", "e-commerce", "produtos", "vendas", "comprar", "shopping"],
  summary: "Uma vitrine de moda que coloca os produtos no centro, acelera a descoberta e transforma desejo em pedido.",
  defaultColor: "marrom",
  layout: "editorial",
  brand: { name: "Aurora Studio", slogan: "Vista o que faz sentido para você" },
  hero: {
    eyebrow: "Nova coleção · Inverno 2026",
    title: "Peças para viver o seu",
    highlight: "próximo capítulo",
    subtitle: "Uma curadoria essencial de roupas, texturas e formas para montar looks que acompanham o seu ritmo. Escolha, favorite e peça pelo WhatsApp.",
    cta: "Comprar pelo WhatsApp",
    secondaryCta: "Explorar coleção",
    badges: ["Envio para todo o Brasil", "Troca fácil em até 30 dias", "Compra segura pelo WhatsApp"],
  },
  image: "1483985988355-763728e1935b",
  portfolio: ["1483985988355-763728e1935b", "1496747611176-843222e1e57c", "1529139574466-a303027c1d8b", "1515886657613-9f3515b0c78f", "1525507119028-ed4c629a60a3", "1485968579580-b6d095142e6e"],
  gallery: ["1496747611176-843222e1e57c", "1529139574466-a303027c1d8b", "1515886657613-9f3515b0c78f"],
  stats: [
    { value: "+2 mil", label: "pedidos enviados" },
    { value: "4,9", label: "avaliação das clientes" },
    { value: "30 dias", label: "para trocar com facilidade" },
  ],
  services: [
    { icon: "gift", title: "Lançamentos toda semana", desc: "Novidades escolhidas para renovar o armário sem excessos e com combinações que funcionam." },
    { icon: "truck", title: "Entrega acompanhada", desc: "Você recebe o código de rastreio e acompanha o pedido do nosso ateliê até a sua porta." },
    { icon: "heart", title: "Curadoria que entende você", desc: "Favoritos, tamanhos e sugestões para encontrar peças com mais personalidade e menos dúvida." },
  ],
  why: { kicker: "Comprar ficou mais gostoso", title: "Uma loja feita para você encontrar, decidir e usar", text: "Produtos bem apresentados, informação clara e uma conversa humana quando você precisar. O catálogo é o começo; a experiência continua no atendimento.", points: ["Fotos reais em diferentes ângulos", "Medidas e caimento explicados em cada peça", "Atendimento próximo para ajudar no tamanho", "Embalagem bonita, pronta para presentear"] },
  offerings: { kicker: "Seleção Aurora", title: "Peças que já viraram favoritas", subtitle: "Preços de demonstração. O catálogo completo pode ser atualizado no painel da sua loja.", variant: "cards", items: [
    { name: "Vestido Amora", desc: "Midi fluido com alças reguláveis", price: "R$ 289", tag: "Mais vendido", highlight: true },
    { name: "Camisa Horizonte", desc: "Algodão encorpado e corte amplo", price: "R$ 179" },
    { name: "Calça Aura", desc: "Alfaiataria reta de cintura alta", price: "R$ 249" },
    { name: "Bolsa Brisa", desc: "Couro macio com alça ajustável", price: "R$ 219" },
  ] },
  steps: [
    { title: "Descubra seu look", desc: "Use a busca, os filtros e os favoritos para encontrar peças que combinam com você." },
    { title: "Escolha os detalhes", desc: "Abra o produto, veja as imagens, confira medidas e selecione tamanho e cor." },
    { title: "Monte seu carrinho", desc: "Adicione rapidamente e confira o total atualizado antes de falar com a equipe." },
    { title: "Finalize no WhatsApp", desc: "Receba atendimento humano, condições de envio e o link de pagamento." },
  ],
  testimonials: [
    { name: "Marina Alves", role: "Cliente Aurora", text: "As fotos mostram muito bem o caimento e a tabela de medidas me ajudou a acertar de primeira. A embalagem é um carinho à parte." },
    { name: "Bia Monteiro", role: "Cliente desde 2024", text: "Amo poder salvar as peças e montar o carrinho sem pressa. Quando chamei no WhatsApp, já tinham todas as informações do meu pedido." },
    { name: "Lívia Rocha", role: "Cliente Aurora", text: "Comprei a camisa e a calça para uma viagem. As duas peças conversam entre si e chegaram antes do prazo." },
  ],
  faq: [
    { q: "Como escolho meu tamanho?", a: "Abra o produto e consulte a tabela de medidas. Se ainda ficar em dúvida, envie suas medidas pelo WhatsApp e ajudamos a escolher." },
    { q: "Quais são as formas de pagamento?", a: "Depois de montar o carrinho, nossa equipe confirma frete, disponibilidade e envia as opções de pagamento pelo WhatsApp." },
    { q: "Posso trocar uma peça?", a: "Sim. A primeira troca pode ser solicitada em até 30 dias após o recebimento, desde que a peça esteja sem uso e com etiqueta." },
  ],
  contact: { city: "São Paulo", address: "Rua Harmonia, 420 — Vila Madalena", hours: "Seg a sex, 9h às 18h · Sáb, 10h às 15h" },
  whatsappMessage: "Olá! Vim pela Aurora Studio e gostaria de ajuda para escolher algumas peças.",
};

export type FashionProduct = {
  slug: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  image: string;
  images: string[];
  description: string;
  sizes: string[];
  colors: string[];
  stock: number;
  rating: number;
  reviews: number;
  tag?: string;
  reviewsList: { name: string; rating: number; text: string; date: string }[];
};

export const fashionProducts: FashionProduct[] = [
  { slug: "vestido-amora", name: "Vestido Amora", category: "Vestidos", price: 289, oldPrice: 349, image: "1483985988355-763728e1935b", images: ["1483985988355-763728e1935b", "1496747611176-843222e1e57c", "1529139574466-a303027c1d8b"], description: "Vestido midi de caimento fluido, com alças reguláveis e recorte que valoriza a silhueta sem apertar. Uma peça versátil para dias de trabalho, encontros e celebrações.", sizes: ["PP", "P", "M", "G"], colors: ["Vinho", "Preto", "Areia"], stock: 8, rating: 4.9, reviews: 128, tag: "Mais vendido", reviewsList: [{ name: "Marina A.", rating: 5, text: "O tecido tem um movimento lindo e o tamanho ficou certinho.", date: "há 2 semanas" }, { name: "Camila R.", rating: 5, text: "Usei em um casamento e recebi muitos elogios.", date: "há 1 mês" }] },
  { slug: "camisa-horizonte", name: "Camisa Horizonte", category: "Camisas", price: 179, image: "1515886657613-9f3515b0c78f", images: ["1515886657613-9f3515b0c78f", "1525507119028-ed4c629a60a3"], description: "Camisa de algodão encorpado, corte amplo e acabamento impecável. Fica linda aberta sobre uma regata ou fechada com a manga dobrada.", sizes: ["P", "M", "G", "GG"], colors: ["Branco", "Azul", "Listrado"], stock: 14, rating: 4.8, reviews: 86, tag: "Novo", reviewsList: [{ name: "Bia M.", rating: 5, text: "A modelagem é moderna e o tecido não fica transparente.", date: "há 4 dias" }] },
  { slug: "calca-aura", name: "Calça Aura", category: "Calças", price: 249, oldPrice: 299, image: "1506629905607-45e6f9a43b46", images: ["1506629905607-45e6f9a43b46", "1485968579580-b6d095142e6e"], description: "Alfaiataria reta de cintura alta, com toque macio e estrutura para acompanhar sua rotina. Combine com tênis, salto ou a nossa camisa Horizonte.", sizes: ["34", "36", "38", "40", "42"], colors: ["Preto", "Caramelo"], stock: 6, rating: 4.7, reviews: 64, reviewsList: [{ name: "Lívia R.", rating: 5, text: "Veste muito bem e não amassa fácil.", date: "há 3 semanas" }] },
  { slug: "bolsa-brisa", name: "Bolsa Brisa", category: "Acessórios", price: 219, image: "1548036328-c9fa89d128fa", images: ["1548036328-c9fa89d128fa", "1523779917675-b6ed3a42a561"], description: "Bolsa estruturada em material macio, com alça ajustável e espaço para tudo o que você precisa levar. Minimalista, leve e feita para acompanhar todos os dias.", sizes: ["Único"], colors: ["Caramelo", "Preto", "Off-white"], stock: 11, rating: 4.9, reviews: 42, reviewsList: [{ name: "Nina F.", rating: 5, text: "Cabe tudo e combina com absolutamente tudo.", date: "há 1 semana" }] },
  { slug: "blazer-luz", name: "Blazer Luz", category: "Casacos", price: 329, oldPrice: 399, image: "1591369822096-ffd140ec948f", images: ["1591369822096-ffd140ec948f", "1551488831-00ddcb6c6bd3"], description: "Blazer de corte levemente oversized para deixar qualquer produção mais interessante. Forro leve e ombros estruturados na medida.", sizes: ["P", "M", "G"], colors: ["Areia", "Preto"], stock: 4, rating: 4.8, reviews: 37, tag: "Últimas peças", reviewsList: [{ name: "Joana P.", rating: 5, text: "A peça transforma um look básico em segundos.", date: "há 2 meses" }] },
  { slug: "regata-nuvem", name: "Regata Nuvem", category: "Blusas", price: 99, image: "1485968579580-b6d095142e6e", images: ["1485968579580-b6d095142e6e", "1485230895905-ec40ba36b9bc"], description: "Regata essencial de toque suave, decote equilibrado e acabamento duplo. A base perfeita para montar camadas.", sizes: ["PP", "P", "M", "G"], colors: ["Branco", "Preto", "Rosa"], stock: 20, rating: 4.6, reviews: 29, reviewsList: [{ name: "Ana C.", rating: 5, text: "Básica do jeito que eu precisava, com tecido ótimo.", date: "há 1 mês" }] },
  { slug: "saia-mare", name: "Saia Maré", category: "Saias", price: 189, image: "1551488831-00ddcb6c6bd3", images: ["1551488831-00ddcb6c6bd3", "1515372039744-b8f02a3ae446", "1515886657613-9f3515b0c78f"], description: "Saia midi com movimento leve, cintura marcada e acabamento que deixa a produção pronta sem esforço.", sizes: ["PP", "P", "M", "G"], colors: ["Preto", "Terracota", "Verde"], stock: 9, rating: 4.8, reviews: 51, tag: "Favorita", reviewsList: [{ name: "Clara V.", rating: 5, text: "O comprimento é perfeito e a saia gira linda.", date: "há 5 dias" }] },
  { slug: "tenis-norte", name: "Tênis Norte", category: "Acessórios", price: 239, oldPrice: 279, image: "1542291026-7eec264c27ff", images: ["1542291026-7eec264c27ff", "1495555961986-6d4c1ecb7be3", "1525966222134-fcfa99b8ae77"], description: "Tênis urbano de linhas limpas, palmilha confortável e combinação fácil com todos os seus looks.", sizes: ["35", "36", "37", "38", "39"], colors: ["Branco", "Preto"], stock: 7, rating: 4.7, reviews: 33, reviewsList: [{ name: "Rafa S.", rating: 5, text: "Confortável desde o primeiro uso.", date: "há 2 semanas" }] },
  { slug: "cardigan-sereno", name: "Cardigan Sereno", category: "Casacos", price: 229, image: "1496747611176-843222e1e57c", images: ["1496747611176-843222e1e57c", "1529139574466-a303027c1d8b", "1515886657613-9f3515b0c78f"], description: "Tricô leve para usar aberto ou fechado, com textura macia e cartela neutra que combina com tudo.", sizes: ["P", "M", "G"], colors: ["Areia", "Cinza", "Vinho"], stock: 12, rating: 4.9, reviews: 45, tag: "Conforto", reviewsList: [{ name: "Tati L.", rating: 5, text: "Quentinho na medida e muito elegante.", date: "há 3 semanas" }] },
  { slug: "top-alvorada", name: "Top Alvorada", category: "Blusas", price: 119, image: "1485230895905-ec40ba36b9bc", images: ["1485230895905-ec40ba36b9bc", "1485968579580-b6d095142e6e", "1515886657613-9f3515b0c78f"], description: "Top de malha canelada com alças largas e sustentação confortável para usar sozinho ou em camadas.", sizes: ["PP", "P", "M", "G"], colors: ["Preto", "Off-white", "Rosa"], stock: 18, rating: 4.6, reviews: 22, reviewsList: [{ name: "Malu P.", rating: 5, text: "A malha é firme e não marca.", date: "há 1 mês" }] },
];
