# Configuração OpenCode Zen + Kimi (e OCR)

Este guia explica como configurar o detector para usar a **API do OpenCode Zen** (Kimi) e habilitar o **OCR de prints** no modo "Subir Print".

## 📋 Pré-requisitos

1. **Node.js** instalado (versão 18 ou superior)
2. **Conta no OpenCode** - [Criar conta](https://opencode.ai/)
3. **API Key do OpenCode Zen** - Obtenha em: https://opencode.ai/zen

## 🔧 Passo a Passo

### 1. Obter API Key do OpenCode Zen

1. Acesse https://opencode.ai/zen
2. Faça login ou crie uma conta
3. Gere sua API Key (começa com `sk-`)
4. Copie a chave para usar no próximo passo

### 2. Configurar Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env.local`:

```bash
copy .env.example .env.local
```

Edite o arquivo `.env.local` e adicione sua API key do OpenCode:

```env
# OpenCode Zen API
OPENCODE_API_KEY="sk-seu-opencode-api-key-aqui"
OPENCODE_ZEN_URL="https://api.opencode.ai/v1"

# Opcional: fixe o modelo se der erro de "model not found"
OPENCODE_MODEL=""

# OCR (Tesseract)
TESSERACT_LANG="por"

# Opcional: cache do OCR para acelerar depois da primeira execucao
TESSERACT_CACHE_PATH=""

# Opcional: log de progresso do OCR no terminal
DEBUG_OCR=""
```

### 3. Iniciar o Servidor de Desenvolvimento

```bash
npm run dev
```

O detector estará disponível em: http://localhost:3000/detector

## 🧪 Testando a Integração

1. Acesse http://localhost:3000/detector
2. Cole um texto de conversa no campo
3. Clique em "Verificar Risco"
4. O sistema tentará usar OpenCode Zen/Kimi primeiro, depois Ollama, e por último heurística

### Testar OCR (Subir Print)

1. Abra http://localhost:3000/detector
2. Selecione "Subir Print"
3. Envie um PNG/JPG (idealmente recortado para a conversa)
4. Clique em "Ler Print e Analisar"

Na primeira execução o OCR pode demorar um pouco para baixar dados de linguagem.

## 🔍 Como Funciona a Prioridade

A API tenta os providers na seguinte ordem:

1. **OpenCode Zen + Kimi K2.5** (mais avançado) - Requer `OPENCODE_API_KEY`
2. **Ollama** (IA local) - Requer Ollama instalado localmente
3. **Heurística** (fallback) - Funciona sempre, mas menos preciso

## 🐛 Troubleshooting

### Erro: "Failed to fetch"

Verifique se:
- O servidor Next.js está rodando (`npm run dev`)
- A variável `OPENCODE_API_KEY` está configurada corretamente

### Erro: "API Key inválida" ou "Unauthorized"

- Verifique se copiou a API key completa do OpenCode Zen (começa com `sk-`)
- Certifique-se de não ter espaços extras no .env.local
- Verifique se sua API key ainda é válida e não expirou

### Erro: "Model not found"

O modelo pode ter um nome diferente na API. Tente:
- `kimi-k2.5`
- `opencode/kimi-k2.5` 
- Verifique a documentação atual em https://opencode.ai/zen

## 📊 Diferença entre Providers

| Provider | Qualidade | Requisitos | Custo |
|----------|-----------|------------|-------|
| OpenCode Zen + Kimi | ⭐⭐⭐ Excelente | API Key OpenCode Zen | Gratuito (limite) / Pago |
| Ollama | ⭐⭐⭐ Boa | PC local | Gratuito |
| Heurística | ⭐ Básica | Nenhum | Gratuito |

## 🔐 Segurança

- A API Key do OpenCode Zen nunca é exposta ao frontend
- As análises são processadas no servidor (Server-side)
- O texto analisado não é armazenado permanentemente

## 📝 Notas

- O OpenCode Zen oferece modelos pré-testados e otimizados
- Pode haver rate limits dependendo do seu plano
- Para uso em produção, considere upgrade no plano OpenCode Zen

## 🆘 Suporte

Em caso de problemas:
1. Verifique os logs do console do servidor (`npm run dev`)
2. Confira se todas as variáveis de ambiente estão configuradas
3. Teste a API do OpenCode Zen diretamente via curl:

```bash
curl https://api.opencode.ai/v1/models \
  -H "Authorization: Bearer sk-sua-opencode-api-key"
```

4. Consulte a documentação oficial: https://opencode.ai/docs/zen

## 🎯 Próximos Passos

- [ ] Adicionar mais providers de IA
- [ ] Implementar cache de análises
- [ ] Adicionar histórico de conversas analisadas
- [ ] Configurar rate limiting
