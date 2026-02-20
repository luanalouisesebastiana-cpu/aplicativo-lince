import { NextResponse } from "next/server";
import type { ApiErrorResponse } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  tab: "image" | "profile";
  profileUrl?: string;
  notes?: string;
  extractedText?: string;
};

type OkResponse = {
  ok: true;
  steps: string[];
  provider: "opencode" | "fallback";
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json<ApiErrorResponse>({ error: "JSON inválido" }, { status: 400 });
  }

  const tab = body?.tab;
  if (tab !== "image" && tab !== "profile") {
    return NextResponse.json<ApiErrorResponse>({ error: "Campo 'tab' inválido" }, { status: 400 });
  }

  const apiKey = process.env.OPENCODE_API_KEY;
  const baseUrl = process.env.OPENCODE_ZEN_URL || "https://api.opencode.ai/v1";
  const model = (process.env.OPENCODE_MODEL || "opencode/kimi-k2.5").trim();

  const context =
    tab === "image"
      ? `Texto extraído (OCR):\n${String(body.extractedText || "").slice(0, 4000)}`
      : `Perfil: ${String(body.profileUrl || "").slice(0, 400)}\nNotas: ${String(body.notes || "").slice(0, 1500)}`;

  const fallbackSteps =
    tab === "image"
      ? [
          "Recorte apenas a conversa para reduzir ruído.",
          "Compare datas/horários citados no print com outros registros.",
          "Procure frases contraditórias e mudanças de versão.",
          "Salve trechos importantes no Cofre com contexto.",
        ]
      : [
          "Verifique se o perfil tem histórico consistente (datas, fotos, posts).",
          "Observe padrões repetidos de imagens/legendas.",
          "Peça evidências verificáveis (sem confronto).",
          "Registre links e capturas no Cofre.",
        ];

  if (!apiKey) {
    return NextResponse.json<OkResponse>({ ok: true, steps: fallbackSteps, provider: "fallback" });
  }

  const system =
    "Você é um assistente que cria um checklist curto e prático de verificação manual. " +
    "Retorne APENAS JSON válido no formato { steps: string[] } com 6 a 8 itens. " +
    "Sem instruções ilegais, sem invasão, sem doxxing. Foco em verificação ética e segurança.";

  const user =
    `Crie checklist para: ${tab === "image" ? "print/conversa" : "perfil"}.\n` +
    `Contexto:\n${context}`;

  try {
    let res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.2,
        max_tokens: 300,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok && (res.status === 400 || res.status === 422)) {
      res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          temperature: 0.2,
          max_tokens: 300,
        }),
      });
    }

    if (!res.ok) {
      const t = await res.text().catch(() => "");
      console.error("[reverse-search] error:", res.status, t);
      return NextResponse.json<OkResponse>({ ok: true, steps: fallbackSteps, provider: "fallback" });
    }

    const data = (await res.json()) as unknown;
    const root = asRecord(data);
    const choices = root?.choices;
    const first = Array.isArray(choices) ? asRecord(choices[0]) : null;
    const msg = first ? asRecord(first.message) : null;
    const content = msg && typeof msg.content === "string" ? msg.content : "";
    if (!content) {
      return NextResponse.json<OkResponse>({ ok: true, steps: fallbackSteps, provider: "fallback" });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      const start = content.indexOf("{");
      const end = content.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) {
        return NextResponse.json<OkResponse>({ ok: true, steps: fallbackSteps, provider: "fallback" });
      }
      parsed = JSON.parse(content.slice(start, end + 1));
    }

    const obj = asRecord(parsed);
    const stepsRaw = obj?.steps;
    const steps = Array.isArray(stepsRaw)
      ? stepsRaw.map((s) => String(s)).filter(Boolean).slice(0, 8)
      : fallbackSteps;

    return NextResponse.json<OkResponse>({ ok: true, steps, provider: "opencode" });
  } catch {
    return NextResponse.json<OkResponse>({ ok: true, steps: fallbackSteps, provider: "fallback" });
  }
}
