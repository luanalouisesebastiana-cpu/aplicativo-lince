---
description: Guia completo para instalar e usar o Antigravity Kit (ag-kit)
---

# Antigravity Kit (ag-kit) Workflow

Este workflow guia você na instalação e uso do Antigravity Kit, uma coleção de templates de agentes, skills e workflows para potenciar seu desenvolvimento.

## 1. Instalação e Inicialização

O `ag-kit` instala uma pasta `.agent` no seu projeto contendo todos os recursos.

### Instalação Global (Recomendado)

```bash
npm install -g @vudovn/ag-kit
```

### Inicializar no Projeto

Navegue até a raiz do seu projeto e execute:

```bash
ag-kit init
```
*Isso criará a pasta `.agent/` com todas as skills e prompts.*

**Nota sobre .gitignore:**
Se estiver usando Cursor ou Windsurf, NÃO adicione `.agent/` ao `.gitignore` do projeto, pois isso pode impedir a indexação. Em vez disso, use `.git/info/exclude`.

## 2. Como Usar

### Agentes Especialistas
O sistema detecta automaticamente qual "persona" deve responder com base no seu pedido. Você não precisa invocar manualmente, mas pode se quiser:
- `@frontend-specialist`: Para React, CSS, Tailwind.
- `@backend-specialist`: Para Node, Python, SQL.
- `@security-auditor`: Para revisão de vulnerabilidades.
- `@debugger`: Para análise de erros.

### Skills (Habilidades)
As skills são carregadas automaticamente pelo contexto. Exemplos:
- Se você pedir "crie um teste unitário", a skill de TDD é ativada.
- Se pedir "analise a performance", a skill de Performance Tuning entra em ação.

### Workflows (Slash Commands)
Use estes comandos no chat para iniciar processos estruturados:

| Comando | Descrição |
| :--- | :--- |
| `/brainstorm` | Refinar ideias antes de codar |
| `/plan` | Criar um plano de implementação detalhado |
| `/test` | Gerar e rodar testes |
| `/debug` | Iniciar processo de debugging sistemático |
| `/ui-ux-pro-max` | Design mode (50 estilos visuais) |
| `/orchestrate` | Coordenação multi-agente para tarefas complexas |

## 3. Manutenção

Para atualizar o kit para a versão mais recente:

```bash
ag-kit update
```

Para verificar o status da instalação:

```bash
ag-kit status
```
