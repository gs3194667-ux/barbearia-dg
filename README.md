# Barbearia DG

## 1. Banco de dados (Supabase)
1. Reative o projeto `dg-barbearia` no painel do Supabase.
2. Em **SQL Editor**, cole todo o `banco.sql` e clique em **Run** (só uma vez).
3. Em **Authentication > Users**, clique em **Add user** e crie o e-mail e a senha do barbeiro.
4. No SQL Editor, rode (troque o e-mail):

       insert into dg_barbeiros select id from auth.users where email = 'EMAIL_DO_BARBEIRO';

5. Em **Project Settings > API Keys**, copie a chave `anon` ou `publishable` e cole no `config.js`.
   Nunca use a `service_role` nem a `secret`.

## 2. GitHub
1. Repositório **Public** `barbearia-dg` (já criado).
2. Os arquivos já estão na raiz da branch `main`.
3. **Settings > Pages**: Source = *Deploy from a branch*, Branch = `main`, pasta `/ (root)`, **Save**.

Depois de alguns minutos:
- Cliente: `https://gs3194667-ux.github.io/barbearia-dg/`
- Barbeiro: `https://gs3194667-ux.github.io/barbearia-dg/barbeiro.html`

## 3. Instagram
**Editar perfil > Links > Adicionar link externo** e cole o link do **cliente**.

## 4. Antes de divulgar
- Entre na área do barbeiro e confira valores, horários, chave Pix e telefone.
- Faça um agendamento de teste e cancele depois.
- O pagamento por Pix é conferido manualmente pelo comprovante.
- O barbeiro vê os agendamentos ao abrir o painel ou tocar em **Atualizar**.

## Como o site foi feito
HTML, CSS e JavaScript puros, sem etapa de build. O banco e o login são do Supabase.

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página do cliente |
| `cliente.js` | Escolha de corte, horário, pagamento e aviso por WhatsApp |
| `barbeiro.html` | Página do barbeiro |
| `barbeiro.js` | Login, agendamentos, valores, horários, Pix e telefone |
| `style.css` | Visual das duas páginas |
| `config.js` | Conexão com o Supabase |
| `banco.sql` | Tabelas, regras de segurança (RLS) e funções de agendamento |
