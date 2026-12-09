# APROVA AI

Plataforma de preparação para concursos públicos: plano de estudos, banco de questões, simulados, desempenho e IA (Claude).

## Estrutura

```
index.js, app.json,        App nativo (Expo SDK 58) para iPhone e Android
  package.json, src/       Usa o mesmo Supabase e a mesma função de IA
docs/                      App (PWA) publicado pelo GitHub Pages
  index.html               O app inteiro
  config.js                URL e chave pública (anon) do Supabase  ← você preenche
  manifest.json, icone-*   Ícone e instalação na tela de início do iPhone
supabase/
  01_estrutura.sql         Tabelas, segurança (RLS), limite diário da IA
  02_questoes.sql          36 questões iniciais do banco
  functions/ia/index.ts    Edge Function que conversa com a IA
```

## Passo a passo (dá para fazer todo pelo celular, no navegador)

### 1. Criar o projeto no Supabase
1. Entre em supabase.com > **New project**. Nome: `aprova-ai`. Região: **South America (São Paulo)**. Guarde a senha do banco.
2. Espere o projeto ficar pronto (1 a 2 minutos).

### 2. Criar as tabelas
1. Menu **SQL Editor** > **New query**.
2. Copie todo o conteúdo de `supabase/01_estrutura.sql`, cole e toque em **Run**.
3. Nova query com o conteúdo de `supabase/02_questoes.sql` > **Run**.
4. Em **Table Editor** devem aparecer: perfis, questoes (36 linhas), respostas, favoritos, uso_ia.

### 3. Criar a função da IA
1. Escolha a IA:
   - **Grátis (Gemini):** em aistudio.google.com, entre com sua conta Google > **Get API key** > **Create API key**. Não pede cartão. No plano grátis, o Google pode usar os textos enviados para melhorar os produtos dele.
   - **Paga (Claude):** chave em platform.claude.com/settings/keys, com créditos comprados em Billing.
2. No Supabase: **Edge Functions** > **Secrets** > adicione `GEMINI_API_KEY` (grátis) **ou** `ANTHROPIC_API_KEY` (Claude). Se as duas existirem, o app usa o Gemini.
   - Opcional: `LIMITE_IA_DIA` (padrão 30 usos por pessoa por dia), `MODELO_GEMINI` (padrão `gemini-flash-latest`) e `MODELO_IA` (Claude; padrão `claude-sonnet-5-5`).
3. **Edge Functions** > **Deploy a new function** > **Via Editor**. Nome: `ia` (exatamente assim).
4. Apague o código de exemplo e cole o código em duas partes, em sequência: `supabase/functions/ia/parte1.txt` e depois `parte2.txt` (juntas formam o `index.ts`). Toque em **Deploy**.

### 4. Configurar o login por e-mail
1. **Authentication** > **URL Configuration**:
   - **Site URL**: o endereço do app no GitHub Pages (passo 6), por exemplo `https://SEU-USUARIO.github.io/aprova-ai/`
   - **Redirect URLs**: adicione o mesmo endereço.
2. **Authentication** > **Providers** > **Email**: deixe ligado, com "Confirm email" ativado.

### 5. Ligar o app ao Supabase
1. **Project Settings** > **API**: copie a **Project URL** e a chave **anon public**.
2. No GitHub, abra `docs/config.js`, toque no lápis (editar), cole os dois valores e faça **Commit changes**.
   - A chave anon é pública por natureza; a segurança vem das regras RLS. Nunca coloque a chave `service_role` nem a da Anthropic no app.

### 6. Publicar o app
1. No repositório do GitHub: **Settings** > **Pages** > Source: **Deploy from a branch** > Branch `main`, pasta `/docs` > **Save**.
2. Em 1 a 2 minutos o app fica em `https://SEU-USUARIO.github.io/aprova-ai/`.
3. No iPhone, abra esse endereço no Safari > Compartilhar > **Adicionar à Tela de Início**.

### 7. Testar
- Crie uma conta, confirme o e-mail, entre.
- Preencha o perfil, responda questões, toque em "Por que errei?", gere questões, cole um edital.
- Entre em outro aparelho com a mesma conta: o progresso deve aparecer.

## Segurança
- Cada usuário só lê e altera os próprios dados (RLS em todas as tabelas).
- O acerto de cada resposta é calculado no banco, não no app.
- A chave da IA fica só no servidor; cada pessoa tem limite diário de uso.
- "Excluir minha conta" (perfil) apaga tudo do usuário, como a Apple exige para apps na App Store.

## App nativo (Expo)

### Testar de graça no iPhone (Expo Go)
1. Instale o **Expo Go** pela App Store e entre com a sua conta Expo.
2. No Safari, abra **snack.expo.dev** e entre com a mesma conta.
3. No menu do Snack, toque em **Import git repository** e cole `https://github.com/emersondias5/aprova-ai`.
4. Escolha **iOS** na pré-visualização e abra no Expo Go (ou leia o QR code com a câmera).

Entre com a mesma conta do app web: os dados são os mesmos.
Os links de confirmação de e-mail e de nova senha abrem a versão web.

### Publicar no TestFlight / App Store (exige Apple Developer pago)
1. Abra **launch.expo.dev**, cole o link deste repositório e escolha **App Store**.
2. Entre com a conta Expo e depois com a conta Apple Developer e toque em **Launch**.

## Próxima etapa
Etapa 7: publicação nas lojas (App Store e Google Play) e ampliação do banco de questões.
