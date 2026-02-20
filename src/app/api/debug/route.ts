import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
    const apiKey = process.env.LONGCAT_API_KEY;
    const model = process.env.LONGCAT_MODEL || "LongCat-Flash-Lite";
    const baseURL = "https://api.longcat.chat/openai/v1/chat/completions";

    const debugInfo = {
        hasGeminiKey: !!process.env.GEMINI_API_KEY,
        hasLongCatKey: !!apiKey,
        apiKeyPrefix: apiKey ? apiKey.substring(0, 5) : "N/A",
        model,
        baseURL,
        nodeVersion: process.version,
    };

    if (!apiKey) {
        return NextResponse.json({ ...debugInfo, error: "Missing API Key" });
    }

    try {
        console.log("Debug: Starting fetch to LongCat...");
        const startTime = Date.now();

        const response = await fetch(baseURL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model,
                messages: [
                    { role: "user", content: "Teste de conexão rápido." }
                ],
                max_tokens: 50
            })
        });

        const duration = Date.now() - startTime;
        console.log(`Debug: Fetch complete in ${duration}ms. Status: ${response.status}`);

        const text = await response.text();

        let json;
        try {
            json = JSON.parse(text);
        } catch {
            json = text;
        }

        return NextResponse.json({
            ...debugInfo,
            duration,
            status: response.status,
            statusText: response.statusText,
            response: json
        });

    } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error("Unknown error");
        return NextResponse.json({
            ...debugInfo,
            error: err.message,
            stack: err.stack
        }, { status: 500 });
    }
}
