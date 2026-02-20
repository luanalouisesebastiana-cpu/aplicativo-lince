import { NextResponse } from "next/server";
import { createWorker, PSM } from "tesseract.js";
import type { ApiErrorResponse } from "@/lib/types";
import { mkdir } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

type OcrResponse = {
  ok: true;
  text: string;
  method: "ai-vision" | "tesseract" | "pdf-parse";
};

/* ═══════════════════════════════════════════════════════
   1. IA VISION — Método principal (lê prints perfeitamente)
   Envia a imagem diretamente para a IA com visão.
   Funciona com LongCat, OpenAI-compatible, ou Gemini.
   ═══════════════════════════════════════════════════════ */

async function extractTextWithAIVision(
  imageBuffer: Buffer,
  mimeType: string
): Promise<string | null> {
  // Tentar LongCat/OpenAI-compatible Vision
  const longcatKey = process.env.LONGCAT_API_KEY;
  const longcatModel = process.env.LONGCAT_VISION_MODEL || process.env.LONGCAT_MODEL || "LongCat-Flash-Lite";
  const longcatUrl = process.env.LONGCAT_BASE_URL || "https://api.longcat.chat/openai/v1/chat/completions";

  // Tentar OpenCode/Kimi Vision
  const opencodeKey = process.env.OPENCODE_API_KEY;
  const opencodeUrl = process.env.OPENCODE_ZEN_URL || "https://api.opencode.ai/v1";

  const base64Image = imageBuffer.toString("base64");
  const dataUrl = `data:${mimeType};base64,${base64Image}`;

  const systemPrompt =
    "Você é um extrator de texto de imagens. Sua ÚNICA tarefa é transcrever TODO o texto visível na imagem, " +
    "preservando a estrutura da conversa. " +
    "Regras:\n" +
    "- Transcreva EXATAMENTE o que está escrito, sem adicionar ou interpretar nada.\n" +
    "- Se for um print de conversa (WhatsApp, Instagram, etc), preserve quem disse o quê.\n" +
    "- Inclua horários, nomes, status, tudo que estiver visível.\n" +
    "- Use formato simples: 'Nome: mensagem [horário]' para cada mensagem.\n" +
    "- Se não conseguir ler alguma parte, marque como [ilegível].\n" +
    "- Retorne APENAS o texto extraído, sem explicações.";

  const userContent = [
    {
      type: "text" as const,
      text: "Extraia todo o texto desta imagem/print de conversa:",
    },
    {
      type: "image_url" as const,
      image_url: { url: dataUrl },
    },
  ];

  // ─── Tentativa 1: LongCat Vision ───
  if (longcatKey) {
    try {
      console.log(`[OCR-Vision] Tentando LongCat Vision (${longcatModel})...`);
      const start = Date.now();

      const res = await fetch(longcatUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${longcatKey}`,
        },
        body: JSON.stringify({
          model: longcatModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
          temperature: 0.1,
          max_tokens: 4000,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text && text.length > 10) {
          console.log(`[OCR-Vision] LongCat OK em ${Date.now() - start}ms (${text.length} chars)`);
          return text;
        }
      } else {
        const errText = await res.text().catch(() => "");
        console.warn(`[OCR-Vision] LongCat falhou (${res.status}):`, errText.slice(0, 200));
      }
    } catch (err) {
      console.warn("[OCR-Vision] LongCat erro:", err instanceof Error ? err.message : err);
    }
  }

  // ─── Tentativa 2: OpenCode/Kimi Vision ───
  if (opencodeKey) {
    try {
      console.log("[OCR-Vision] Tentando OpenCode Vision...");
      const start = Date.now();

      const res = await fetch(`${opencodeUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${opencodeKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENCODE_VISION_MODEL || "kimi-k2",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
          temperature: 0.1,
          max_tokens: 4000,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text && text.length > 10) {
          console.log(`[OCR-Vision] OpenCode OK em ${Date.now() - start}ms (${text.length} chars)`);
          return text;
        }
      } else {
        console.warn(`[OCR-Vision] OpenCode falhou (${res.status})`);
      }
    } catch (err) {
      console.warn("[OCR-Vision] OpenCode erro:", err instanceof Error ? err.message : err);
    }
  }

  // ─── Tentativa 3: Google Gemini Vision ───
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (geminiKey) {
    try {
      console.log("[OCR-Vision] Tentando Gemini Vision...");
      const start = Date.now();

      const geminiModel = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: systemPrompt + "\n\nExtraia todo o texto desta imagem:" },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Image,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4000,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text && text.length > 10) {
          console.log(`[OCR-Vision] Gemini OK em ${Date.now() - start}ms (${text.length} chars)`);
          return text;
        }
      } else {
        console.warn(`[OCR-Vision] Gemini falhou (${res.status})`);
      }
    } catch (err) {
      console.warn("[OCR-Vision] Gemini erro:", err instanceof Error ? err.message : err);
    }
  }

  // Nenhum provedor de IA Vision disponível ou todos falharam
  console.log("[OCR-Vision] Nenhum provedor de IA Vision retornou resultado.");
  return null;
}

/* ═══════════════════════════════════════════════════════
   2. TESSERACT — Fallback para quando IA Vision não funcionar
   ═══════════════════════════════════════════════════════ */

let workerPromise: Promise<Awaited<ReturnType<typeof createWorker>>> | null = null;
let workerLangKey: string | null = null;
let ocrQueue: Promise<void> = Promise.resolve();

function cacheDir() {
  return process.env.TESSERACT_CACHE_PATH || path.join(process.cwd(), ".cache", "tesseract");
}

async function getWorker(lang: string) {
  const normalized = lang.trim() || "por";
  if (workerPromise && workerLangKey === normalized) return workerPromise;

  workerLangKey = normalized;
  workerPromise = (async () => {
    await mkdir(cacheDir(), { recursive: true });

    const worker = await createWorker(normalized, undefined, {
      cachePath: cacheDir(),
      logger: process.env.DEBUG_OCR ? (m) => console.log("[OCR]", m.status, m.progress) : undefined,
    });

    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
    });

    return worker;
  })();

  return workerPromise;
}

async function extractTextWithTesseract(buf: Buffer): Promise<string> {
  const lang = (process.env.TESSERACT_LANG || "por").trim() || "por";

  // Otimizar imagem com Sharp
  let optimizedBuf: Buffer<ArrayBufferLike> = buf as Buffer<ArrayBufferLike>;
  try {
    console.log("[OCR-Tesseract] Otimizando imagem com Sharp...");
    const sharp = (await import("sharp")).default;
    optimizedBuf = await sharp(buf)
      .resize({ width: 1800, withoutEnlargement: true })
      .sharpen()  // Melhora nitidez para OCR
      .grayscale()
      .normalize() // Melhora contraste
      .toBuffer();
  } catch {
    console.warn("[OCR-Tesseract] Sharp falhou, usando buffer original.");
    optimizedBuf = buf;
  }

  let extractedText = "";
  console.log("[OCR-Tesseract] Iniciando reconhecimento...");
  const startOcr = Date.now();

  await (ocrQueue = ocrQueue
    .then(async () => {
      const worker = await getWorker(lang);
      const result = await worker.recognize(optimizedBuf, {}, { text: true });
      extractedText = String(result.data.text || "");
    })
    .catch(async (err) => {
      console.error("[OCR-Tesseract] Worker falhou:", err);
      workerPromise = null;
      workerLangKey = null;
      throw err;
    }));

  console.log(`[OCR-Tesseract] Finalizado em ${Date.now() - startOcr}ms (${extractedText.length} chars)`);

  return extractedText
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ═══════════════════════════════════════════════════════
   3. ROTA POST — Orquestra os métodos
   Prioridade: PDF→pdf-parse | Imagem→AI Vision→Tesseract
   ═══════════════════════════════════════════════════════ */

function badRequest(message: string) {
  return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 400 });
}

function bytesToMB(bytes: number) {
  return bytes / (1024 * 1024);
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return badRequest("FormData inválido");
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return badRequest("Arquivo ausente (campo 'file')");
  }

  const maxMB = 10;
  if (file.size > maxMB * 1024 * 1024) {
    return badRequest(`Arquivo muito grande (${bytesToMB(file.size).toFixed(1)}MB). Max ${maxMB}MB.`);
  }

  const mime = file.type || "";
  const isImage =
    mime === "image/png" ||
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/webp";
  const isPdf = mime === "application/pdf";

  if (!isImage && !isPdf) {
    return badRequest("Formato inválido. Envie PNG, JPG, WebP ou PDF.");
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());

    // ── PDF: extrair texto direto com pdf-parse ──
    if (isPdf) {
      console.log("[OCR] Processando PDF com pdf-parse...");
      const startPdf = Date.now();

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse");
      const pdfData = await pdfParse(buf);
      const pdfText = (pdfData.text || "")
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      console.log(`[OCR] PDF processado em ${Date.now() - startPdf}ms (${pdfData.numpages} págs, ${pdfText.length} chars)`);

      if (pdfText.length < 3) {
        return badRequest("O PDF não contém texto legível. Tente enviar uma imagem/print.");
      }

      return NextResponse.json<OcrResponse>({ ok: true, text: pdfText, method: "pdf-parse" });
    }

    // ── Imagem: IA Vision (principal) → Tesseract (fallback) ──
    console.log(`[OCR] Processando imagem (${mime}, ${bytesToMB(file.size).toFixed(1)}MB)...`);

    // MÉTODO 1: IA Vision (muito superior para prints de conversa)
    const aiText = await extractTextWithAIVision(buf, mime);
    if (aiText && aiText.length >= 10) {
      return NextResponse.json<OcrResponse>({ ok: true, text: aiText, method: "ai-vision" });
    }

    // MÉTODO 2: Tesseract OCR (fallback)
    console.log("[OCR] IA Vision não disponível, usando Tesseract como fallback...");
    const tesseractText = await extractTextWithTesseract(buf);
    if (tesseractText.length >= 5) {
      return NextResponse.json<OcrResponse>({ ok: true, text: tesseractText, method: "tesseract" });
    }

    // Nenhum método conseguiu extrair texto
    return NextResponse.json<ApiErrorResponse>(
      { error: "Não consegui extrair texto da imagem. Tente uma imagem mais nítida ou use o modo texto." },
      { status: 422 }
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha no processamento";
    console.error("[OCR] Route error:", message);
    return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
  }
}
