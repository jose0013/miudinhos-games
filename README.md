# 🎮 Miudinhos Games

Site privado do grupo para registrar os jogos que vocês jogam, dar nota, escrever reviews, comentar, montar o backlog, sortear o que jogar e ver estatísticas (quem é mais exigente, quem discorda de quem…).

- **Funciona no PC e no celular.** No celular dá para "Adicionar à tela inicial", e ele abre como se fosse um app.
- **É privado.** Cada um entra com a conta Google (ou por um link no e-mail) e, no primeiro acesso, digita o **código de convite** do grupo. Sem o código, a pessoa não vê nada.
- **Não custa nada.** O site fica no GitHub Pages e os dados no Supabase, ambos no plano gratuito.

## Testar agora (modo demonstração)

Enquanto o Supabase não estiver configurado em `config.js`, o site roda em **modo demonstração**: vem com dados de exemplo, e tudo fica salvo só no navegador de quem está usando.

## Colocar no ar para o grupo (uma vez só)

### 1. Banco de dados (Supabase)
1. No seu projeto do Supabase, abra **SQL Editor** → **New query**.
2. Cole todo o conteúdo de `supabase/schema.sql`.
3. **No final do texto, troque `TROQUE-ESTE-CODIGO` pelo código de convite do grupo.** Faça isso só no Supabase, nunca neste arquivo: ele fica público no GitHub.
4. Clique em **Run**. Deve aparecer "Success".
5. Abra **Project Settings → API Keys** (ou o botão **Connect**) e copie a **Project URL** e a chave **anon** / **publishable**. Cole as duas em `config.js`.
   - Essa chave pode ficar no site; a segurança vem das regras do banco.
   - **Nunca** coloque no site a chave **service_role** / **secret**.

### 2. Site no ar (GitHub Pages)
1. Envie estes arquivos para um repositório público no GitHub (por exemplo `clube-dos-jogos`).
2. No repositório, abra **Settings → Pages**. Em *Branch*, escolha `main` e a pasta `/ (root)`, e clique em **Save**.
3. Em um ou dois minutos o site estará em `https://SEU-USUARIO.github.io/clube-dos-jogos/`.

### 3. Endereço do site no Supabase
Em **Authentication → URL Configuration**:
- **Site URL**: o endereço do site (passo 2.3);
- **Redirect URLs**: adicione o mesmo endereço.

### 4. Botão "Entrar com Google"
1. No Supabase, abra **Authentication → Sign In / Providers → Google** e copie a **Callback URL** (algo como `https://xxxx.supabase.co/auth/v1/callback`). Deixe essa aba aberta.
2. Em outra aba, abra https://console.cloud.google.com e crie um projeto (qualquer nome, ex. "Clube").
3. No menu, procure **Google Auth Platform** (ou "Tela de consentimento OAuth"):
   - **Branding**: nome do app (ex. "Miudinhos Games") e seu e-mail.
   - **Audience** (Público): **External** (Externo).
4. Em **Clients** (Clientes) → **Create client**:
   - Tipo: **Web application** (Aplicativo da Web).
   - **Authorized JavaScript origins**: `https://SEU-USUARIO.github.io`
   - **Authorized redirect URIs**: a Callback URL do Supabase (passo 4.1).
   - Clique em **Create** e copie o **Client ID** e o **Client secret**.
5. Volte ao Supabase (passo 4.1), ative o Google, cole o Client ID e o Client secret e salve.
6. No Google, em **Audience**, clique em **Publish app** (Publicar). Sem isso, só as contas que você cadastrar como "usuários de teste" conseguem entrar.

Pronto! Mande no grupo o link do site e o código de convite.

## Busca de jogos (RAWG)
A busca automática de jogos usa o RAWG, um banco de jogos gratuito:
1. Crie uma conta em https://rawg.io e abra https://rawg.io/apidocs → **Get API Key**.
2. Preencha o formulário (nome do site: Miudinhos Games; endereço: o do site) e copie a chave.
3. Cole a chave em `config.js`, em `rawgKey`.

Sem a chave, o site funciona, mas os jogos são adicionados à mão.

## Atualizações do banco
Quando o site ganhar recursos novos, pode vir um arquivo `supabase/atualizacao-N.sql`. Rode cada um uma vez no SQL Editor, em ordem.

## Trocar o código de convite
No Supabase, abra **SQL Editor** e rode:
```sql
update settings set invite_code = 'codigo-novo';
```
Quem já entrou continua entrando; o código novo vale só para quem ainda não entrou. Use um código longo, com 12 letras e números ou mais.

Cada conta pode errar o código 5 vezes por hora, e o site todo, 50 vezes por dia. Se um amigo ficar bloqueado, libere com:
```sql
delete from join_attempts;
```

## Tirar alguém do grupo
No Supabase, abra **Table Editor → members** e apague a linha da pessoa. Se ela não souber o código atual, não entra mais (troque o código, se for o caso).

## Personalizar
- **Nome, frase e cor do site:** `config.js`.
- **Visual:** as cores ficam no topo de `app.css` (o tema é escolhido em `config.js`).

## Arquivos
| Arquivo | O que é |
|---|---|
| `index.html` | Página principal |
| `app.js` | Telas e funções do site |
| `store.js` | Onde os dados são salvos (navegador ou Supabase) |
| `config.js` | Configurações (nome do grupo, Supabase) |
| `app.css` | Visual (uma folha de estilo só) |
| `supabase/schema.sql` | Criação do banco e regras de acesso |
