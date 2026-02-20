import { NextResponse } from "next/server";
import type { ApiErrorResponse } from "@/lib/types";

export const runtime = "nodejs";

type AnalyzeBody = {
  text: string;
};

type AiAnalysisResponse = {
  ok: true;
  risk: number;
  label: "Baixo" | "Moderado" | "Alto";
  hints: string[];
  provider: "opencode" | "longcat" | "ollama" | "heuristic";
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function labelFromRisk(risk: number): AiAnalysisResponse["label"] {
  return risk < 35 ? "Baixo" : risk < 70 ? "Moderado" : "Alto";
}

let cachedZenModel: string | null = null;
let cachedZenModelAt = 0;

async function resolveZenModel(baseUrl: string, apiKey: string): Promise<string[]> {
  const explicit = process.env.OPENCODE_MODEL;
  if (typeof explicit === "string" && explicit.trim()) {
    return [explicit.trim()];
  }

  const now = Date.now();
  if (cachedZenModel && now - cachedZenModelAt < 10 * 60 * 1000) {
    return [cachedZenModel];
  }

  // Default guesses (in case /models is not available)
  const fallback = ["opencode/kimi-k2.5", "kimi-k2.5", "opencode/kimi-k2", "kimi-k2"];

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
      },
    });

    if (!res.ok) return fallback;
    const json = (await res.json()) as unknown;
    const root = asRecord(json);
    const data = root?.data;
    if (!Array.isArray(data)) return fallback;

    const ids = data
      .map((item) => asRecord(item)?.id)
      .filter((id): id is string => typeof id === "string");

    const preferred = ids.find((id) => /kimi/i.test(id) && /(k2\.5|k2)/i.test(id)) || ids.find((id) => /kimi/i.test(id));
    if (preferred) {
      cachedZenModel = preferred;
      cachedZenModelAt = now;
      return [preferred, ...fallback.filter((m) => m !== preferred)];
    }

    return fallback;
  } catch {
    return fallback;
  }
}

async function analyzeWithOpenCodeZen(text: string): Promise<AiAnalysisResponse | null> {
  const apiKey = process.env.OPENCODE_API_KEY;
  const baseUrl = process.env.OPENCODE_ZEN_URL || "https://api.opencode.ai/v1";

  if (!apiKey) {
    console.log("[OpenCode Zen] OPENCODE_API_KEY não configurada");
    return null;
  }

  const systemPrompt =
    "Você é a LINCE, uma especialista em segurança emocional e relacionamentos. Você fala de mulher para mulher: é empática, protetora, direta e acolhedora. " +
    "Sua missão é validar os sentimentos da usuária e identificar manipulação (gaslighting, love bombing, breadcrumbing) e táticas de poder. " +
    "Analise o texto e retorne APENAS um JSON válido com a estrutura:\n" +
    "{\n" +
    '  "risk": 0-100,\n' +
    '  "label": "Baixo" | "Moderado" | "Alto",\n' +
    '  "hints": ["dica1", "dica2", "dica3"]\n' +
    "}\n\n" +
    "BASE DE CONHECIMENTO (Detecte estes padrões):\n" +
    "- NARCISISMO: Excesso de 'Eu', vitimização, grandiosidade, falta de empatia.\n" +
    "- GASLIGHTING: Negação da realidade, minimizar sentimentos, distorção de fatos.\n" +
    "- PSICOPATIA/SOCIOPATIA: \n" +
    "  * Amor Transacional: 'Te amo' usado como moeda de troca ou para conseguir algo.\n" +
    "  * Charme Superficial: Elogios excessivos seguidos de frieza (Love Bombing -> Descarte).\n" +
    "  * Dissociação: Falar de atos cruéis sem emoção, uso do tempo passado para eventos recentes.\n" +
    "- TÁTICAS DE PODER (Manipulação Avançada):\n" +
    "  * Lei 3 (Ocultar Intenções): Ambiguidade proposital, cortinas de fumaça, falsas confissões.\n" +
    "  * Lei 4 (Dizer menos que o necessário): Respostas vagas ou monossilábicas para evitar compromisso e manter mistério.\n" +
    "  * Lei 12 (Honestidade Seletiva): Confessar algo pequeno e irrelevante para esconder uma mentira grande.\n" +
    "  * Lei 32 (Jogar com Fantasias): Promessas grandiosas de futuro ('Vamos casar', 'Você é minha alma gêmea') para manter controle.\n" +
    "- QUEBRA DE LIMITES: Insistência após um 'não', invasão de privacidade.\n\n" +
    "Diretrizes:\n" +
    "- Hints: Devem parecer conselhos de uma amiga sábia e alerta. 'Amiga, cuidado...', 'Isso é tática de controle'.\n" +
    "- Risco Alto (70-100): Se detectar Táticas de Poder, Gaslighting ou padrões Psicopáticos. Seja firme.\n" +
    "- Sem 'mansplaining'. Seja calorosa, mas cirúrgica na análise.";

  const userPrompt = `Texto para análise: ${text}`;

  try {
    const models = await resolveZenModel(baseUrl, apiKey);

    const baseBody = {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 500,
    };

    console.log("[OpenCode Zen] Iniciando análise...");

    // Try a few likely model IDs and also tolerate APIs that don't support response_format.
    let lastErrorText: string | null = null;
    let data: unknown = null;
    for (const model of models) {
      // First attempt: JSON mode
      const bodyJsonMode = {
        ...baseBody,
        model,
        response_format: { type: "json_object" },
      };
      let res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(bodyJsonMode),
      });

      if (!res.ok && (res.status === 400 || res.status === 422)) {
        // Second attempt: no response_format
        const bodyPlain = { ...baseBody, model };
        res = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify(bodyPlain),
        });
      }

      if (!res.ok) {
        lastErrorText = await res.text().catch(() => null);
        continue;
      }

      data = (await res.json()) as unknown;
      break;
    }

    if (!data) {
      if (lastErrorText) console.error("[OpenCode Zen] Falha:", lastErrorText);
      return null;
    }

    // Extrair o conteúdo da resposta
    const root = asRecord(data);
    const choices = root?.choices;
    const first = Array.isArray(choices) ? asRecord(choices[0]) : null;
    const message = first ? asRecord(first.message) : null;
    const content = message && typeof message.content === "string" ? message.content : null;
    if (!content) {
      console.log("[OpenCode Zen] Sem conteúdo na resposta");
      return null;
    }

    // Parse do JSON retornado
    let parsed: { risk?: number; label?: string; hints?: string[] };
    try {
      parsed = JSON.parse(content);
    } catch {
      // Tentar extrair JSON do texto
      const start = content.indexOf("{");
      const end = content.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) {
        console.log("[OpenCode Zen] JSON inválido na resposta");
        return null;
      }
      parsed = JSON.parse(content.slice(start, end + 1));
    }

    const risk = clamp(Number(parsed.risk), 0, 100);
    const labelRaw = String(parsed.label || "");
    const label: AiAnalysisResponse["label"] =
      labelRaw === "Baixo" || labelRaw === "Moderado" || labelRaw === "Alto"
        ? labelRaw
        : labelFromRisk(risk);

    const hintsArr = parsed.hints;
    const hints = Array.isArray(hintsArr)
      ? hintsArr.map((h: unknown) => String(h)).slice(0, 3)
      : [
        "Amiga, confie no que você sente. Sua intuição é poderosa.",
        "Anote tudo o que aconteceu. Não deixe ele confundir sua memória.",
        "Busque apoio de quem te ama de verdade. Você não está louca.",
      ];

    return {
      ok: true,
      risk,
      label,
      hints,
      provider: "opencode",
    };
  } catch (error) {
    console.error("[OpenCode Zen] Erro na análise:", error);
    return null;
  }
}

async function analyzeWithLongCat(text: string): Promise<AiAnalysisResponse | null> {
  const apiKey = process.env.LONGCAT_API_KEY;
  const model = process.env.LONGCAT_MODEL || "LongCat-Flash-Lite";
  const baseUrl = process.env.LONGCAT_BASE_URL || "https://api.longcat.chat/openai/v1/chat/completions";
  if (!apiKey) return null;

  console.log(`[Analysis] Usando LongCat (${model})...`);

  const systemPrompt =
    "Você é a LINCE. Fale como uma amiga protetora. " +
    "Analise buscando: Narcisismo, Gaslighting, Psicopatia (Charme superficial, Amor transacional) e Táticas de Poder (Ocultar intenções, Honestidade seletiva, Jogar com fantasias). " +
    "Se detectar esses padrões, o RISCO É ALTO (>70). " +
    "Retorne APENAS JSON válido: { risk: 0-100, label: 'Baixo'|'Moderado'|'Alto', hints: ['frase1', 'frase2', 'frase3'] }. " +
    "hints: conselhos diretos e empáticos. Use 'Amiga', 'Cuidado', 'Isso é manipulação'.";

  const userPrompt = `Texto para análise: ${text}`;

  try {
    const bodyJsonMode = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.2,
      max_tokens: 500,
      response_format: { type: "json_object" },
    };

    let res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(bodyJsonMode),
    });

    if (!res.ok && (res.status === 400 || res.status === 404 || res.status === 422)) {
      const bodyPlain = { ...bodyJsonMode } as Record<string, unknown>;
      delete bodyPlain.response_format;
      res = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(bodyPlain),
      });
    }

    if (!res.ok) return null;
    const data = (await res.json()) as unknown;

    const root = asRecord(data);
    const choices = root?.choices;
    const first = Array.isArray(choices) ? asRecord(choices[0]) : null;
    const message = first ? asRecord(first.message) : null;
    const content = message && typeof message.content === "string" ? message.content : null;
    if (!content) return null;

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      const start = content.indexOf("{");
      const end = content.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) return null;
      parsed = JSON.parse(content.slice(start, end + 1));
    }

    const obj = asRecord(parsed);
    if (!obj) return null;

    // Accept both new and legacy shapes from LongCat prompt variants.
    const riskSource = obj.risk ?? obj.score;
    const risk = clamp(Math.round(Number(riskSource)), 0, 100);
    const label = labelFromRisk(risk);

    const defaultHints = [
      "Amiga, peça pra ele explicar isso de novo, com calma.",
      "Anote as datas e o que foi dito. A verdade não muda.",
      "Você não está exagerando. Busque apoio de quem te conhece.",
    ];

    const hintsFromHints = Array.isArray(obj.hints)
      ? obj.hints.map((h) => String(h).trim()).filter(Boolean).slice(0, 3)
      : [];

    const hintsFromFlags = Array.isArray(obj.flags)
      ? obj.flags
        .map((h) => String(h).trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((h) => `Observe este sinal: ${h}`)
      : [];

    let hints = hintsFromHints.length ? hintsFromHints : hintsFromFlags;
    const looksCopied = (h: string) =>
      /^\s*(pessoa\s*[ab]?\s*:|a:|b:)/i.test(h) || /pessoa\s*[ab]?\s*:/i.test(h);

    if (hints.length !== 3 || hints.some(looksCopied)) {
      hints = defaultHints;
    }

    return {
      ok: true,
      risk,
      label,
      hints,
      provider: "longcat",
    };
  } catch {
    return null;
  }
}

async function analyzeWithOllama(text: string): Promise<AiAnalysisResponse | null> {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL;
  const apiKey = process.env.OLLAMA_API_KEY;
  if (!model) return null;

  const prompt =
    "Você é a LINCE. Analise buscando: Narcisismo, Gaslighting, Psicopatia (amor transacional) e Táticas de Poder (honestidade seletiva, jogar com fantasias). " +
    "Se detectar esses padrões, RISCO ALTO (>70). " +
    "Retorne APENAS um JSON válido (sem texto extra) com a estrutura exata:\n" +
    "{\n" +
    '  \"risk\": numero inteiro 0-100,\n' +
    '  \"label\": \"Baixo\" | \"Moderado\" | \"Alto\",\n' +
    '  \"hints\": [\"...\", \"...\", \"...\"]\n' +
    "}\n\n" +
    "Regras:\n" +
    "- label deve bater com risk: Baixo 0-34, Moderado 35-69, Alto 70-100\n" +
    "- hints: 3 conselhos de amiga, empáticos e diretos ('Amiga, cuidado...', 'Isso é tática de poder').\n" +
    "- Nao faca diagnostico\n\n" +
    "Texto (JSON string): " +
    JSON.stringify(text);

  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (apiKey && apiKey.trim()) {
      // Some hosted/proxied Ollama deployments require an API key.
      headers["authorization"] = `Bearer ${apiKey.trim()}`;
      headers["x-api-key"] = apiKey.trim();
    }

    const url = `${baseUrl.replace(/\/$/, "")}/api/generate`;
    const bodyJson = {
      model,
      prompt,
      format: "json",
      stream: false,
      options: {
        temperature: 0,
      },
    };

    let res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyJson),
    });

    // Some Ollama deployments may not support `format`. Retry without it.
    if (!res.ok && (res.status === 400 || res.status === 404 || res.status === 422)) {
      const bodyPlain = { ...bodyJson } as Record<string, unknown>;
      delete bodyPlain.format;
      res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(bodyPlain),
      });
    }

    if (!res.ok) return null;
    const json = (await res.json()) as { response?: string };
    if (!json?.response) return null;

    let parsed: unknown;
    try {
      parsed = JSON.parse(json.response);
    } catch {
      const start = json.response.indexOf("{");
      const end = json.response.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) return null;
      parsed = JSON.parse(json.response.slice(start, end + 1));
    }

    const obj = asRecord(parsed);
    if (!obj) return null;

    const risk = clamp(Math.round(Number(obj.risk)), 0, 100);
    const label = labelFromRisk(risk);

    const defaultHints = [
      "Peça esclarecimentos com calma e objetividade.",
      "Registre fatos (datas/horarios) para reduzir confusao.",
      "Se isso se repetir, busque apoio de alguem de confianca.",
    ];

    const hintsArr = obj.hints;
    let hints = Array.isArray(hintsArr) ? hintsArr.map((h) => String(h).trim()).filter(Boolean).slice(0, 3) : [];

    const looksCopied = (h: string) =>
      /^\s*(pessoa\s*[ab]?\s*:|a:|b:)/i.test(h) || /pessoa\s*[ab]?\s*:/i.test(h);

    if (hints.length !== 3 || hints.some(looksCopied)) {
      hints = defaultHints;
    }

    return {
      ok: true,
      risk,
      label,
      hints,
      provider: "ollama",
    };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let body: AnalyzeBody;
  try {
    body = (await req.json()) as AnalyzeBody;
  } catch {
    return NextResponse.json<ApiErrorResponse>({ error: "JSON inválido" }, { status: 400 });
  }

  if (typeof body?.text !== "string" || body.text.trim().length < 5) {
    return NextResponse.json<ApiErrorResponse>({ error: "Campo 'text' inválido" }, { status: 400 });
  }

  const normalized = body.text.trim();

  // Tentar OpenCode Zen primeiro
  const opencode = await analyzeWithOpenCodeZen(normalized);
  if (opencode) return NextResponse.json(opencode);

  // Fallback para LongCat (OpenAI-compatible)
  const longcat = await analyzeWithLongCat(normalized);
  if (longcat) return NextResponse.json(longcat);

  // Fallback para Ollama (IA local)
  const ollama = await analyzeWithOllama(normalized);
  if (ollama) return NextResponse.json(ollama);

  // Fallback heurístico
  const score = clamp(normalized.length / 220, 0.05, 0.95);
  const pct = Math.round(score * 100);
  const label = labelFromRisk(pct);

  return NextResponse.json<AiAnalysisResponse>({
    ok: true,
    risk: pct,
    label,
    provider: "heuristic",
    hints: [
      "Cole mais contexto (sem dados sensiveis) para melhorar a analise.",
      "Registre frases exatas, datas e reacoes.",
      "Se houver risco, procure apoio de pessoas de confianca.",
    ],
  });
}
