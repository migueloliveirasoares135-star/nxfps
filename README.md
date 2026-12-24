# NXFPS — painel de otimização + gerenciador de keys

Três peças no mesmo repositório:

| Peça | O que é | Onde roda |
| --- | --- | --- |
| **App do cliente** (`client/`, `src-tauri/`) | Tauri (Windows): ativação de key, painel de otimização e auto-update | PC do cliente |
| **API** (`server/`, `drizzle/`) | Express + tRPC + MySQL: ativa/valida keys, assina o token de licença | Seu servidor |
| **App admin** (`client/admin/`) | Site separado só para gerenciar keys (gerar, resetar HWID, revogar, logs) e trocar a senha | `https://seu-servidor/admin` |

## Primeira configuração

```bash
pnpm install                 # atualiza o pnpm-lock.yaml (novas dependências do updater) — commite o arquivo
cp .env.example .env
pnpm admin:hash              # gera ADMIN_PASSWORD_HASH e ADMIN_JWT_SECRET -> cole no .env
pnpm keys:license            # gera LICENSE_PRIVATE_KEY (servidor) e VITE_LICENSE_PUBLIC_KEY (app)
pnpm db:migrate              # aplica as migrações (inclui durationDays e auditLogs)
```

## Rodando em desenvolvimento

```bash
pnpm dev            # API em http://localhost:3000
pnpm dev:admin      # admin em http://localhost:3001/admin/ (proxy para a API)
pnpm desktop:dev    # app Tauri (use VITE_API_URL=http://localhost:3100 e PORT=3100 na API,
                    # porque o Tauri dev ocupa a porta 3000)
```

## Produção

`pnpm build` gera `dist/public` (cliente), `dist/admin` (admin) e `dist/index.js` (servidor).
Suba o servidor atrás de HTTPS e use `TRUST_PROXY=1` se houver proxy/CDN. O admin fica em `/admin`.

## App desktop: URL da API e CSP

O app empacotado não tem servidor local: a URL da API e a chave pública da licença ficam em
`.env.production` na raiz do repo (commitado — é a fonte única, não use secret do GitHub para elas).
Fica na raiz porque `envDir` em `vite.config.ts` é a raiz; um `.env` dentro de `client/` é ignorado pelo build.
Confira que a origem da API está liberada no `connect-src` da CSP em `src-tauri/tauri.conf.json` (hoje `https://nxfps.onrender.com`).

## Auto-update (GitHub Releases)

1. `pnpm tauri signer generate -w ~/.tauri/nxfps.key` — guarde a chave privada (se perder, não dá mais para atualizar quem já instalou).
2. Cole a chave **pública** em `plugins.updater.pubkey` e ajuste `endpoints` (seu usuário/repositório) em `src-tauri/tauri.conf.json`.
3. No GitHub, crie os secrets: `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` e `RELEASE_TOKEN`
   (token com escrita no repositório público `nxfps-updates`, onde ficam os instaladores — o repo de código é privado).
   Só a chave de assinatura do updater vai em secret; `VITE_API_URL` e `VITE_LICENSE_PUBLIC_KEY` vivem em `.env.production` na raiz.
4. Para lançar: suba a versão em `package.json`, `src-tauri/Cargo.toml` e `src-tauri/tauri.conf.json`, depois `git tag v1.0.1 && git push origin v1.0.1`.
   O workflow `.github/workflows/release.yml` gera o instalador e o `latest.json`. O app checa ao abrir e na aba **Atualizações**.

O primeiro instalador que você distribuir já precisa ser uma build com o updater.

## Segurança do admin (`/admin`)

- **Trocar a senha pelo painel:** entre em `/admin` → **Configurações** → **Alterar senha**. A senha nova precisa ter 12+ caracteres, com letras e números, e é gravada com hash scrypt na tabela `adminSettings` (criada automaticamente pelo servidor na primeira leitura; não precisa rodar migração). As outras sessões abertas são desconectadas na hora; este navegador continua conectado.
- **Verificação em duas etapas (2FA):** em **Configurações** → **Ativar verificação em duas etapas**. Escaneie o QR Code com Google Authenticator, Microsoft Authenticator ou Authy (ou digite a chave manual) e confirme com o código de 6 dígitos. O servidor mostra **8 códigos de recuperação** uma única vez — guarde-os. Nos próximos logins, depois da senha, o painel pede o código do app (TOTP RFC 6238: HMAC-SHA1, 30 s, 6 dígitos, janela ±30 s); cada código só vale uma vez. Os códigos de recuperação funcionam uma vez cada e ficam guardados só como hash com sal. Para desativar, use o botão em Configurações e confirme a senha atual.
- **Perdeu o celular e os códigos de recuperação?** Gere outro hash com `pnpm admin:hash` e troque `ADMIN_PASSWORD_HASH` no Render/.env. Quando o hash do servidor muda, a 2FA é resetada automaticamente e a senha do `.env` volta a valer; depois ative a 2FA de novo. Trocar `ADMIN_JWT_SECRET` também derruba todas as sessões.
- **Encerrar outras sessões:** botão em **Configurações** → gira a versão da sessão sem trocar a senha.
- **Sessão e cookie:** JWT HS256 de 12 horas em cookie `HttpOnly`, `Secure`, `SameSite=Strict`; em produção usa o prefixo `__Host-` (`__Host-nxfps_admin`). Logout revoga o token e apaga o cookie (inclusive o nome antigo `nxfps_admin`). Sessões ficam presas à versão de senha: trocar a senha invalida tokens antigos. Com a 2FA ativa, a senha correta só emite um token temporário de desafio (5 min, também preso à versão da senha); a sessão só nasce depois do código do app.
- **Login:** rate limit de 5 tentativas/15 min por IP e 10/15 min por usuário; código 2FA: 5 tentativas/5 min por IP e por usuário; falhas e bloqueios vão para `auditLogs` (`admin.login`, `admin.login_2fa_failed`, `admin.2fa_enabled`, etc.). Senha sempre conferida com scrypt em tempo constante.
- **Cabeçalhos do painel:** CSP restritiva (só recursos do próprio domínio + Google Fonts), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin` e HSTS (em produção); `robots.txt` bloqueia `/admin`.
- **CSRF:** mutações em `/api/trpc` que carregam o cookie do admin só passam com `Content-Type: application/json`, host igual no `Origin`/`Referer` e `Sec-Fetch-Site: same-origin`. O app desktop não usa esse cookie e não é afetado.
- **Cache:** respostas de `/api/*` e o HTML do `/admin` vão com `Cache-Control: no-store`; assets com hash em `/admin/assets/` podem ficar em cache por 1 ano.
- Depois de atualizar para uma versão com essas mudanças, o painel pede login de novo uma vez (tokens antigos não têm a versão de sessão).

## Como a licença funciona

- A key é gerada no admin (plano + duração). A validade **começa na primeira ativação**.
- O app envia key + HWID (hash do MachineGuid, vindo do Rust). O servidor vincula num UPDATE atômico e devolve um **token ES256** (válido até 7 dias, ou até a licença vencer).
- **Uma key por painel:** cada HWID mantém no máximo uma key ativa. Se outra key for ativada no mesmo painel, a anterior volta a **Pendente** e perde o vínculo (o prazo é preservado), e a troca é registrada em `auditLogs` como `license.replaced`.
- **Gerador e resetador:** abra `/admin` → **Licenças**. O botão **Gerar nova key** cria a key (plano + duração) e o botão ↺ na linha **reseta o HWID** (a key volta a Pendente, sem perder o prazo) para o cliente ativar de novo neste ou em outro PC. Se o login do admin não estiver configurado no servidor, rode `pnpm admin:hash` e defina `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` e `ADMIN_JWT_SECRET`.
- **Sair da key trava o login:** o botão **Sair da key** pede ao servidor para marcar a key como aguardando reset (status **Pendente** com o HWID trocado por `__NXFPS_RESET_PENDENTE__`). Mesmo neste PC, tentar entrar de novo com a mesma key mostra que é preciso o reset do HWID pelo admin. Fechar o app normalmente (sem clicar em Sair da key) mantém o login pelo mesmo HWID. O botão de reset do admin limpa a trava e libera a key para ativar de novo neste ou em qualquer PC.
- O app só abre o painel se o token tiver assinatura válida, for deste HWID e não estiver vencido. Ao abrir, revalida no servidor (renova o token; se a key foi revogada/expirou, volta para a ativação). Sem internet, funciona até o token vencer.
- Ações do admin e logins ficam na tabela `auditLogs` (aba **Logs de atividade**).
- Rate limit: 20 ativações/min por IP; 5 logins/15 min por IP e 10/15 min por usuário; 5 códigos 2FA/5 min por IP e por usuário; 5 tentativas de troca de senha ou de desativar 2FA/15 min por IP e por usuário; 8 confirmações de 2FA/15 min; tudo em memória (com várias instâncias, use um store compartilhado).
- No navegador, o `/admin` rola normalmente na vertical e na horizontal (o `overflow: hidden` do body fica só no app desktop `html.tauri-app`); tabelas largas rolam dentro de `.table-wrap`.

## Limites conhecidos

- O executor de otimizações continua **bloqueado** (`approved: false` em todos os 78 itens). Falta implementar restore point, checagem do SHA-256, confirmação nativa e rollback antes de liberar.
- A verificação do token acontece no JavaScript do app: protege contra copiar `localStorage` entre PCs e contra keys falsas, mas um atacante determinado ainda pode patchar o app. Para mais robustez, mova a verificação para o Rust.
- A fonte Manrope vem do Google Fonts; para funcionar offline, empacote com `@fontsource`.
