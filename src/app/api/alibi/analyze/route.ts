import { NextResponse } from "next/server";
import { analyzeAlibi, analyzeTimestampFromText, ForensicsResult } from "@/lib/forensics";
import { createWorker, PSM } from "tesseract.js";
import path from "node:path";
import { mkdir } from "fs/promises";
import sharp from "sharp";

export const runtime = "nodejs";

let workerPromise: Promise<Awaited<ReturnType<typeof createWorker>>> | null = null;
let workerLangKey: string | null = null;

// Reusing OCR worker logic from ocr/route.ts (simplified for here or we could export/import)
// To stay DRY, we should ideally export `getWorker` from a service, but for now copying to ensure isolation
// and specific params for timestamps if needed.
function cacheDir() {
    return process.env.TESSERACT_CACHE_PATH || path.join(process.cwd(), ".cache", "tesseract");
}

async function getWorker(lang: string = "por") {
    const normalized = lang.trim() || "por";
    if (workerPromise && workerLangKey === normalized) return workerPromise;

    workerLangKey = normalized;
    workerPromise = (async () => {
        await mkdir(cacheDir(), { recursive: true });
        const worker = await createWorker(normalized, undefined, {
            cachePath: cacheDir(),
        });
        // Optimize for sparse text/screenshots
        await worker.setParameters({
            tessedit_pageseg_mode: PSM.SPARSE_TEXT,
        });
        return worker;
    })();
    return workerPromise;
}

export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const claimedTimeStr = formData.get("claimedTime") as string | null;

        if (!claimedTimeStr) {
            return NextResponse.json({ error: "Horário não fornecido." }, { status: 400 });
        }

        const claimedTime = new Date(claimedTimeStr);
        if (isNaN(claimedTime.getTime())) {
            return NextResponse.json({ error: "Horário inválido." }, { status: 400 });
        }

        const files = formData.getAll("files") as File[];
        if (!files || files.length === 0) {
            // Fallback for single 'file' input
            const singleFile = formData.get("file") as File | null;
            if (singleFile) files.push(singleFile);
        }

        if (files.length === 0) {
            return NextResponse.json({ error: "Nenhum arquivo enviado." }, { status: 400 });
        }

        const results: ForensicsResult[] = [];

        // Process sequentially to avoid memory spikes with images/OCR
        for (const file of files) {
            if (!(file instanceof File)) continue;

            const buffer = await file.arrayBuffer();

            // 1. Try EXIF
            const exifResult = await analyzeAlibi(buffer, claimedTime);
            exifResult.fileName = file.name;

            // 2. If NO_METADATA, try OCR
            if (exifResult.verdict === "NO_METADATA" || exifResult.verdict === "SUSPICIOUS") {
                try {
                    const worker = await getWorker(); // Portuguese default

                    // Optimize image for OCR: Resize and specific preprocessing
                    const optimizedBuffer = await sharp(Buffer.from(buffer))
                        .resize(1800, 1800, { fit: 'inside' }) // Reduce resolution for speed
                        .grayscale() // Remove color noise
                        .normalize() // Improve contrast
                        .toBuffer();

                    const ocrRes = await worker.recognize(optimizedBuffer);
                    const text = ocrRes.data.text;

                    const timeAnalysis = analyzeTimestampFromText(text, claimedTime);

                    if (timeAnalysis) {
                        if (timeAnalysis.match) {
                            exifResult.verdict = "OCR_MATCH";
                            exifResult.metadata.ocrTime = timeAnalysis.timeFound;
                            exifResult.details.push(`🔍 OCR: Horário "${timeAnalysis.timeFound}" encontrado na imagem.`);
                            exifResult.details.push(`✅ Compatível com o horário alegado.`);
                            // Remove "NO_METADATA" warning if we found valid info visually
                            exifResult.details = exifResult.details.filter(d => !d.includes("Metadados de data não encontrados"));
                        } else {
                            exifResult.verdict = "OCR_MISMATCH";
                            exifResult.metadata.ocrTime = timeAnalysis.timeFound;
                            exifResult.details.push(`🔍 OCR: Horário "${timeAnalysis.timeFound}" encontrado na imagem.`);
                            exifResult.details.push(`❌ Divergência com horário alegado.`);
                        }
                    } else {
                        exifResult.details.push("👀 OCR executado, mas nenhum horário legível encontrado.");
                    }
                } catch (ocrErr) {
                    console.error("OCR Check failed", ocrErr);
                    exifResult.details.push("⚠️ Falha na leitura visual (OCR).");
                }
            }

            results.push(exifResult);
        }

        // Return array if multiple, or single object if logic demands (frontend expects object for now? 
        // Wait, implementation plan says return array of results. Frontend needs update.)
        return NextResponse.json({ results });

    } catch (error) {
        console.error("Forensics Error:", error);
        return NextResponse.json(
            { error: "Erro ao analisar arquivos." },
            { status: 500 }
        );
    }
}
