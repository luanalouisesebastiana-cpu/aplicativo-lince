import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
    try {
        if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
            // Offline / no-backend mode: return defaults.
            return NextResponse.json({ clarity: 100, count: 0 });
        }

        const supabase = await supabaseServer();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
        }

        // Fetch average risk score
        const { data, error } = await supabase
            .from("analyses")
            .select("risk_score")
            .eq("user_id", user.id);

        if (error) {
            console.error("DB Error:", error);
            return NextResponse.json({ clarity: 100, count: 0 }); // Default to 100 if error or new
        }

        if (!data || data.length === 0) {
            return NextResponse.json({ clarity: 100, count: 0 });
        }

        const totalRisk = data.reduce((acc, curr) => acc + curr.risk_score, 0);
        const avgRisk = totalRisk / data.length;
        const clarity = Math.round(100 - avgRisk);

        return NextResponse.json({ clarity, count: data.length });

    } catch {
        // Avoid noisy logs for local offline runs.
        return NextResponse.json({ clarity: 100, count: 0 });
    }
}
