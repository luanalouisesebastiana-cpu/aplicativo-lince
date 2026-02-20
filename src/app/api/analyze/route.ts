import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { analyzeText } from "@/lib/analyzer";
import { analyzeWithGemini } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(req: Request) {
    try {
        const { text } = await req.json();

        if (!text || typeof text !== "string" || text.trim().length === 0) {
            return NextResponse.json({ error: "Texto inválido" }, { status: 400 });
        }

        console.log("Analyzing text length:", text.length);
        console.log("Has GEMINI_API_KEY:", !!process.env.GEMINI_API_KEY);
        console.log("Has LONGCAT_API_KEY:", !!process.env.LONGCAT_API_KEY);

        if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
            return NextResponse.json({ error: "Supabase não configurado" }, { status: 503 });
        }

        // 1. Authenticate user
        const supabase = await supabaseServer();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
        }

        // 2. Perform Analysis (AI or Heuristic)
        let analysis: { score: number; flags: string[]; analysis?: string; provider: string };

        if (process.env.GEMINI_API_KEY || process.env.LONGCAT_API_KEY) {
            const aiResult = await analyzeWithGemini(text);
            if (aiResult) {
                analysis = { ...aiResult, provider: "gemini" };
            } else {
                // Fallback if AI fails
                const local = analyzeText(text);
                analysis = { ...local, provider: "heuristic_fallback" };
            }
        } else {
            const local = analyzeText(text);
            analysis = { ...local, provider: "heuristic" };
        }

        // 3. Save to Database
        // Note: 'provider' and 'analysis' columns might need to be added to DB if we want to persist them.
        // For now, we save what we can.
        const { error: dbError } = await supabase
            .from("analyses")
            .insert({
                user_id: user.id,
                content: text, // Assuming column is 'content' or 'content_snippet'? Check schema.
                // Re-reading file content from step 747:
                // .insert({ user_id: user.id, content: text, risk_score: analysis.score, flags: analysis.flags })
                risk_score: analysis.score,
                flags: analysis.flags,
            });

        if (dbError) {
            console.error("Database error:", dbError);
            // Don't fail the request if saving history fails, just log it.
            // return NextResponse.json({ error: "Erro ao salvar análise" }, { status: 500 });
        }

        // 4. Return result
        return NextResponse.json(analysis);

    } catch {
        return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
    }
}
