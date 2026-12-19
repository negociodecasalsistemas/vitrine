# Firebase do SiteHub

A configuração pública do Firebase está em `client/src/lib/firebase.ts`.

## No Firebase Console

1. Abra o projeto `meusitevitrine`.
2. Em **Authentication > Sign-in method**, ative:
   - Google;
   - E-mail/senha.
3. Em **Firestore Database**, crie o banco em modo de produção.
4. Publique o conteúdo de `firestore.rules` na aba **Rules**.
5. Em **Authentication > Settings > Authorized domains**, adicione o domínio onde o site será publicado.

O botão **Acessar meu negócio** abre `/meu-negocio`. Cada usuário pode entrar com Google ou criar uma conta com e-mail e senha. Os dados básicos são salvos em:

```text
businesses/{uid}
```

As regras permitem que cada pessoa leia e edite somente o próprio documento.

## Pacote estático

O arquivo `sitehub-static.zip` contém o build pronto para hospedagem estática. Ele inclui o `index.html`, os arquivos JavaScript, CSS e assets gerados pelo Vite. Como o Firebase Web SDK usa a configuração pública do projeto, não é necessário colocar uma chave secreta no frontend.

## Desenvolvimento pelo código-fonte

```bash
pnpm install
pnpm dev:static
```

Para gerar novamente o pacote estático:

```bash
pnpm build:static
```

O resultado ficará em `dist/public`.
