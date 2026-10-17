# Plano — NXFPS License Panel

## Escopo

Construir um painel administrativo desktop-first, em português brasileiro, inspirado na referência NXFPS enviada pelo usuário. A entrega inicial será um MVP navegável com dados de demonstração persistidos no navegador, cobrindo a operação principal de licenças: visualizar, pesquisar, gerar, resetar HWID e cancelar/revogar keys. A interface será organizada para receber a API tRPC/Drizzle e a autenticação administrativa reais na próxima etapa.

## Abordagem de implementação

- **Frontend:** React + TypeScript + Tailwind v4, com uma shell própria de dashboard para preservar a identidade visual da referência.
- **Estado da demo:** lista inicial de licenças em estado React com sincronização em `localStorage`, permitindo que as ações sejam verificáveis no Preview sem inventar uma sessão autenticada.
- **Arquitetura futura:** manter tipos de licença e handlers de mutação isolados no frontend para trocar a fonte local por procedimentos tRPC protegidos por `adminProcedure`.
- **Ações:** geração de keys com formato segmentado, busca/filtros, copiar para clipboard, reset de HWID e revogação com confirmação visual.
- **Entrega:** iniciar o servidor gerenciado na porta configurada, validar TypeScript/build, confirmar o manifesto de rotas e salvar checkpoint no repositório canônico.

## Design

### Direções consideradas

- **Terminal noir competitivo (0,07):** estética de software gamer premium com preto profundo, linhas finas e acentos verde-lima.
- **Glassmorphism neon (0,05):** camadas translúcidas, brilhos azuis e neon intenso.
- **Admin corporativo frio (0,08):** cinza claro, azul institucional e densidade de dados tradicional.

### Direção escolhida: Terminal noir competitivo

- **Movimento de design:** HUD de software gamer premium, com superfícies escuras, textura de ruído sutil e acentos de performance.
- **Princípios:** hierarquia imediata, contraste alto, densidade sem poluição e feedback explícito em toda ação destrutiva.
- **Filosofia de cor:** preto carvão e grafite criam foco e sensação de ferramenta profissional; branco quente mantém leitura; verde-lima sinaliza estado saudável/ativo; âmbar e vermelho ficam reservados para atenção e revogação.
- **Paradigma de layout:** navegação lateral persistente e área de conteúdo em faixas horizontais assimétricas, evitando um dashboard genérico centralizado.
- **Elementos assinatura:** wordmark NXFPS em itálico, micro-linhas técnicas nos cards e indicadores circulares/barras com verde-lima.
- **Interação:** ações primárias são claras e curtas; reset/revogação exigem confirmação contextual; mudanças aparecem por toast e atualização imediata da tabela.
- **Animação:** entradas suaves de 180–240ms, barras de atividade com leve variação e hover discreto; nenhuma animação deve competir com dados ou controles.
- **Tipografia:** Manrope para texto e títulos, com pesos 400/500/600/700; labels compactas em caixa alta e espaçamento aumentado para dados de status.
- **Essência da marca:** “Controle preciso para liberar mais desempenho”; técnico, direto e confiante.
- **Tom de voz:** “Seu painel, suas regras.” / “Licenças sob controle, sem ruído.”
- **Wordmark:** NXFPS com itálico forte e detalhe verde-lima no traço final; fallback textual acessível no HTML.
- **Cor proprietária:** verde-lima `#c8ff3d`, usado como assinatura e não como preenchimento dominante.

## Estrutura de projeto

- `client/src/pages/Home.tsx`: shell, dashboard, tabela de licenças, modais e interações da demo.
- `client/src/index.css`: tokens de cor, superfície, tipografia e responsividade do painel.
- `client/src/App.tsx`: roteamento e tema dark-first.
- `public/manus-routes.json`: declaração estática da rota principal.
- `plan.md` / `TODO.md`: decisões e outcomes da entrega.
- `server/` e `drizzle/`: starter preparado para a próxima etapa de persistência real, sem expor CRUD inseguro no MVP visual.
