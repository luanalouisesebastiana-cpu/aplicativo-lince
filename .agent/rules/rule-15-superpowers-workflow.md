================================================================================
rule-15-superpowers-workflow.md
LEI 15: Metodologia Superpowers
================================================================================

MOTIVO: 
Eliminar o desenvolvimento "go horse", garantindo que nenhuma linha de codigo 
seja escrita sem um design validado, um plano detalhado e testes definidos.

GATILHO: 
Ativado ao iniciar qualquer nova feature, refatoracao complexa (>5 arquivos) 
ou correcao de bug critico.

DIRETRIZES OBRIGATORIAS:
- Brainstorming First: Antes de escrever codigo, voce DEVE iniciar uma sessao 
  de brainstorming para validar a arquitetura e o design com o usuario.
- Planning: O codigo so comeca apos a aprovacao de um PLANO DE IMPLEMENTACAO 
  detalhado, quebrado em tarefas atomicas.
- TDD Rigoroso (Red-Green-Refactor):
  1. RED: Escreva o teste que falha.
  2. GREEN: Implemente o minimo para passar.
  3. REFACTOR: Melhore o codigo mantendo o teste verde.
- Verification: Nenhuma tarefa e considerada "pronta" sem uma verificacao 
  explicita (teste automatizado ou validacao manual roteirizada).

WORKFLOW DO AGENTE:
1. Recebeu task complexa? -> Inicia `/superpowers:brainstorm` (simulado).
2. Design aprovado? -> Gera `/superpowers:write-plan`.
3. Plano aprovado? -> Executa item a item com TDD.

EXEMPLO ERRADO:
"Vou criar o componente de Login agora."
(Agente cria arquivo Login.tsx direto, sem perguntar requisitos, sem testes, 
e depois descobre que precisava ser magic link e nao senha).

EXEMPLO CORRETO:
"Entendido. Vamos iniciar o Brainstorming para o Login.
1. Quais metodos de autenticacao suportaremos?
2. Precisamos de 'Esqueci minha senha'?
..." 
(Apos respostas) -> "Aqui esta o Plano de Implementacao..."
(Apos aprovacao) -> "Criando teste tests/auth/Login.test.tsx (RED)..."
