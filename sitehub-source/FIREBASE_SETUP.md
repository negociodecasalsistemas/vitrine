# Configuração — Firebase + Mercado Pago (Vitrion Sites)

A configuração pública do Firebase está em `client/src/lib/firebase.ts` (projeto `meusitevitrine`).

## 1. Firebase Console

1. **Authentication > Sign-in method**: ative **E-mail/senha** e **Google**.
2. **Authentication > Settings > Authorized domains**: adicione o domínio onde o site será publicado.
3. **Firestore Database**: crie o banco em modo de produção.

## 2. Regras do Firestore (obrigatório)

As regras novas controlam o site no ar/fora do ar e quem pode editar. Para publicar:

```bash
npx firebase-tools deploy --only firestore:rules --project meusitevitrine
```

Ou cole o conteúdo de `firestore.rules` em **Firestore Database > Rules > Publicar**.

Sem essas regras a leitura pública dos sites não funciona como esperado.

## 3. Mercado Pago (cobrança no site)

1. Acesse sua conta **Mercado Pago** real (para receber em produção, não use a de teste).
2. Em **Developers > Suas integrações > sua aplicação > Credenciais de produção**, copie:
   - **Public Key** (começa com `APP_USR-`);
   - **Access Token** (começa com `APP_USR-`).
3. Entre em **Acessar meu negócio** com `excellentservices.excel@gmail.com`, abra **Painel Vitrion > Mercado Pago**, cole as duas chaves, escolha **Produção**, clique em **Testar conexão** e depois **Salvar**.

O Access Token fica em `private/mercadopago`, legível apenas pelo administrador. O teste, a sincronização e o cancelamento usam `/api/mercadopago`, uma função serverless da Vercel que chama a API MP no servidor e valida a sessão do Firebase antes de aceitar a solicitação. Isso evita o erro de CORS no `OPTIONS` que ocorre quando o navegador tenta chamar `/users/me` diretamente. **Não é preciso cadastrar variável de ambiente na Vercel** para esse proxy.

O site cria a assinatura mensal de R$ 99 com cobrança automática no cartão, sem redirecionamento (tokenização pelo SDK JS v2 do Mercado Pago). Se as chaves não estiverem configuradas, o checkout mostra um aviso e o cliente fala com o suporte pelo WhatsApp.

> Importante: com as credenciais de produção salvas, os pagamentos são reais. Faça uma compra de teste antes de divulgar.

## 4. Preço e ajustes

Em **Painel Vitrion > Ajustes** ficam o preço (padrão **R$ 99/mês**), os dias de tolerância após o vencimento, o WhatsApp de suporte, o nome da marca e administradores extras (cadastrados em `admins/{uid}`).

## 5. Publicar o site na Vercel

No projeto da Vercel, configure **Root Directory** para `sitehub-source` (a pasta que contém `package.json`, `vercel.json` e `api/mercadopago.ts`) e faça um novo deploy. A Vercel detecta e publica automaticamente a função `/api/mercadopago`; não adicione `MP_ACCESS_TOKEN` nem `MERCADOPAGO_ACCESS_TOKEN` como variável de ambiente para este código.

Após o deploy, teste **Painel Vitrion > Mercado Pago > Testar conexão** novamente. Se `/api/mercadopago` retornar 404, confira se a função `api/mercadopago.ts` foi incluída no commit e se o Root Directory da Vercel está correto.

## 6. Firebase Hosting (alternativa)

O hosting estático sozinho não executa a função `/api/mercadopago`. Para usar Firebase Hosting como domínio principal, é necessário criar uma Cloud Function equivalente e direcionar `/api/mercadopago` para ela.

```bash
pnpm build:static
firebase deploy --only hosting --project meusitevitrine
```

O frontend estático ficará em `dist/public`.
