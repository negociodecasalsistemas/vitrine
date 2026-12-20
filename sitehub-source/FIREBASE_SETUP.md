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

**Ordem recomendada na atualização:** publique primeiro o novo código na Vercel e configure as variáveis da seção 5; entre no painel administrador, abra **Ajustes > Privacidade e migração** e clique em **Migrar dados antigos**; só então publique estas regras. A migração remove QR Pix e dados antigos de cobrança dos documentos dos sites e os transfere para a coleção privada. Se as regras forem publicadas antes da migração, sites com esses campos antigos ficam temporariamente ocultos ao público até a migração terminar.

## 3. Mercado Pago (cobrança no site)

1. Acesse sua conta **Mercado Pago** real (para receber em produção, não use a de teste).
2. Em **Developers > Suas integrações > sua aplicação > Credenciais de produção**, copie:
   - **Public Key** (começa com `APP_USR-`);
   - **Access Token** (começa com `APP_USR-`).
3. Entre em **Acessar meu negócio** com `excellentservices.excel@gmail.com`, abra **Painel Vitrion > Mercado Pago**, cole as duas chaves, escolha **Produção**, clique em **Testar conexão** e depois **Salvar**.

O Access Token fica em `private/mercadopago`, legível apenas pelo administrador. O teste, a sincronização e o cancelamento usam `/api/mercadopago`, uma função serverless da Vercel que chama a API MP no servidor e valida a sessão do Firebase antes de aceitar a solicitação. Isso evita o erro de CORS no `OPTIONS` que ocorre quando o navegador tenta chamar `/users/me` diretamente. Esse proxy legado lê as credenciais do Firestore; **a nova API de checkout Pix e webhook também precisa da variável de ambiente descrita na seção 5**.

O site oferece assinatura mensal com cobrança automática no cartão (tokenização pelo SDK JS v2 do Mercado Pago) ou Pix no próprio checkout, com QR e código copia-e-cola. **Pix é renovação manual mensal, não débito automático**: o cliente precisa pagar cada cobrança. A confirmação é consultada pelo servidor e recebida por webhook. Se o checkout estiver pausado, os dados do site permanecem salvos.

> Importante: com as credenciais de produção salvas, os pagamentos são reais. Faça uma compra de teste antes de divulgar.

## 4. Preço e ajustes

Em **Painel Vitrion > Ajustes** ficam o preço (padrão **R$ 99/mês**), os dias de tolerância após o vencimento, o WhatsApp de suporte, o nome da marca e administradores extras (cadastrados em `admins/{uid}`).

## 5. Configurar servidor e webhook Pix na Vercel

As funções `/api/checkout` e `/api/mp-webhook` usam Firebase Admin SDK para validar a sessão, atualizar os pagamentos e ativar o site após o Pix. Crie uma conta de serviço Firebase de privilégio mínimo no projeto `meusitevitrine` (**IAM e administrador > Contas de serviço**), gere uma chave JSON e cadastre na Vercel em **Project > Settings > Environment Variables**:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: conteúdo completo do JSON da conta de serviço (uma única variável, incluindo `private_key`; mantenha-o secreto).
- `PUBLIC_APP_URL`: URL HTTPS pública de produção, por exemplo `https://vitrionsites.vercel.app` (evita que a notificação Pix use domínio de preview).

Marque os ambientes Production e Preview conforme apropriado, salve e faça novo deploy. Não publique o JSON em Git, no frontend, nem em arquivos do projeto.

Depois do deploy, em **Mercado Pago Developers > Sua integração > Webhooks**, cadastre a URL `https://SEU-DOMINIO/api/mp-webhook`, selecione o evento **Pagamentos** e salve. Copie o segredo de assinatura da aplicação, abra **Painel Vitrion > Mercado Pago**, cole em **Segredo de assinatura do webhook** e salve as credenciais. Use o endpoint mostrado no próprio painel para o domínio final. O endpoint verifica `x-signature`/`x-request-id`; não remova o segredo.

## 6. Publicar o site na Vercel

No projeto da Vercel, configure **Root Directory** para `sitehub-source` (a pasta que contém `package.json`, `vercel.json` e os arquivos da pasta `api`) e faça um novo deploy. A Vercel detecta e publica automaticamente `/api/mercadopago`, `/api/checkout` e `/api/mp-webhook`. Não adicione `MP_ACCESS_TOKEN` nem `MERCADOPAGO_ACCESS_TOKEN`; o Access Token continua no documento privado Firestore `private/mercadopago`.

Após o deploy, teste **Painel Vitrion > Mercado Pago > Testar conexão** novamente e confira que `/api/checkout` e `/api/mp-webhook` não retornam 404. Se alguma API retornar 404, confira se os arquivos em `api/` foram incluídos e se o Root Directory da Vercel está correto. Faça um pagamento Pix de baixo valor antes de divulgar e confirme que o webhook do Mercado Pago está recebendo eventos.

## 7. Firebase Hosting (alternativa)

O hosting estático sozinho não executa a função `/api/mercadopago`. Para usar Firebase Hosting como domínio principal, é necessário criar uma Cloud Function equivalente e direcionar `/api/mercadopago` para ela.

```bash
pnpm build:static
firebase deploy --only hosting --project meusitevitrine
```

O frontend estático ficará em `dist/public`.
