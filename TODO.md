# TODO — NXFPS License Panel

## 1. Shell administrativa dark e navegação principal — concluído

- O painel deve usar uma navegação lateral com as áreas Início, Otimização, Limpeza de Temporários, Informações do PC, Atualizações, Licença e Configurações.
- O painel deve ter visual escuro, alto contraste, assinatura NXFPS e layout responsivo para desktop e telas menores.
- A área inicial deve apresentar saudação, estado do sistema, resumo de licenças e atividade recente.

## 2. Visão geral de licenças — concluído

- O painel deve mostrar métricas de licenças ativas, em uso, próximas do vencimento e revogadas.
- Deve existir uma tabela operacional com chave, cliente, HWID, plano, expiração, status e ações.
- Deve existir pesquisa por chave, cliente ou HWID e filtro por status.

## 3. Gestão de keys — concluído

- O administrador deve conseguir gerar uma nova key por meio de um modal com plano e duração.
- A nova key deve aparecer imediatamente na tabela com status pendente.
- O administrador deve conseguir copiar a key e abrir detalhes básicos da licença.

## 4. Reset de HWID — concluído

- O administrador deve conseguir resetar o HWID de uma key ativa.
- O reset deve pedir confirmação contextual e limpar o HWID associado, registrando a ação na atividade recente.

## 5. Cancelamento/revogação — concluído

- O administrador deve conseguir revogar/cancelar uma licença.
- O cancelamento deve pedir confirmação contextual, atualizar o status para revogada e registrar a ação.

## 6. Preparação para backend real — aberto para a próxima etapa

- Substituir o estado local por procedimentos tRPC protegidos por `adminProcedure`.
- Criar tabela Drizzle de licenças com key, plano, expiração, HWID, status, usuário e timestamps.
- Conectar autenticação Manus OAuth ao acesso administrativo e migrar as mutações da demo para o banco gerenciado.
