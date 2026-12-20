# Vitrion Sites

Vitrine de sites prontos por nicho, com painel do cliente, painel exclusivo do administrador e assinatura mensal de **R$ 99 por site**, cobrada no próprio site via Mercado Pago (cartão, débito automático mensal, cancelamento a qualquer momento).

Autenticação e dados rodam no Firebase (Authentication + Firestore). A interface é um SPA estático (React 19 + Vite 7 + Tailwind 4), sem tRPC nem banco SQL. Uma função serverless mínima da Vercel (`api/mercadopago.ts`) faz o proxy same-origin das chamadas privadas do Mercado Pago para contornar o bloqueio de preflight CORS; ela valida a sessão Firebase e restringe o acesso ao administrador.

## Como funciona

| Área | Rota | Quem acessa |
| --- | --- | --- |
| Vitrine e modelos | `/`, `/modelo/:slug` | Público |
| Site publicado | `/:slug` e `/s/:id` | Público (só enquanto a mensalidade estiver em dia) |
| Checkout / status do pedido | `/pagamento/:id`, `/pedido/:id` | Cliente |
| Acessar meu negócio (login, painel do cliente) | `/meu-negocio` | Clientes e administrador |
| Editor do site | `/painel/:id` | Dono do site ou administrador |
| Painel Vitrion (exclusivo) | `/admin` | `excellentservices.excel@gmail.com` (e e-mails extras cadastrados) |

O administrador entra pelo mesmo botão **Acessar meu negócio**; ao logar, aparece o atalho **Painel Vitrion**.

## Assinatura (R$ 99/mês)

1. O cliente escolhe um modelo e clica em **Quero este site**.
2. No checkout ele informa os dados do cartão. O Mercado Pago cria uma *preapproval* (`/preapproval`, `auto_recurring` mensal em BRL) e o cartão é cobrado automaticamente todo mês.
3. O pagamento aparece em `payments/{id}` com status `approved`, `pending` ou `rejected`.
4. O site só fica no ar (`status: active`) enquanto `subscription.nextPaymentDate` não vencer. Depois da data, sem pagamento, o site sai do ar automaticamente (as regras do Firestore bloqueiam a leitura pública e a página mostra "Site indisponível"). **Nenhum dado é apagado**: ao pagar novamente o site volta ao ar.
5. O cliente pode cancelar quando quiser pelo painel (cancela a preapproval no Mercado Pago e mantém os dados).

## Painel Vitrion (`/admin`)

- **Visão geral**: receita mensal, sites ativos/vencendo/vencidos, pagamentos com erro e alertas com botão de WhatsApp.
- **Sites**: busca e filtro, criar site para um cliente pelo e-mail, gerenciar (ativar/renovar +30 dias, definir data, bloquear, anotar, excluir) e abrir o editor de qualquer site para alterar textos e imagens pelo cliente.
- **Pagamentos**: histórico com status e atalho de WhatsApp para cada cliente.
- **Mercado Pago**: colar Public Key e Access Token, testar conexão e sincronizar pagamentos.
- **Ajustes**: preço, dias de tolerância, WhatsApp de suporte, textos e administradores extras.

Os dados são sincronizados automaticamente a cada 5 minutos e há um botão de sincronização manual. O telefone do cliente aparece com atalho direto para o WhatsApp.

## Armazenamento (plano gratuito)

- Contas: Firebase Authentication (e-mail/senha e Google).
- Textos e imagens editados: Firestore. As imagens são comprimidas no navegador e gravadas em base64 em `sites/{id}/images/{chave}`; o conteúdo textual em `sites/{id}.content`.
- Coleções: `public/config`, `private/mercadopago`, `businesses/{uid}`, `sites/{id}`, `payments/{id}`, `admins/{uid}`.

## Desenvolvimento

```bash
pnpm install
pnpm dev:static     # servidor de desenvolvimento
pnpm check          # type-check
pnpm build:static   # gera dist/public
```

Hospedagem recomendada: Vercel, com **Root Directory** apontando para `sitehub-source` (a pasta que contém `package.json`, `vercel.json` e `api/mercadopago.ts`). A Vercel publica automaticamente a função `/api/mercadopago` junto com o frontend. Essa rota não exige variável de ambiente: usa a sessão Firebase do admin e as credenciais MP já salvas em `private/mercadopago`. Hospedagem estática pura, incluindo Firebase Hosting sem uma Cloud Function equivalente, não atende o proxy MP.

Configuração do Firebase e do Mercado Pago: veja [FIREBASE_SETUP.md](FIREBASE_SETUP.md).
