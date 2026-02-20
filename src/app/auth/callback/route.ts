import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");
    // if "next" is in param, use it as the redirect URL
    const next = searchParams.get("next") ?? "/dashboard";

    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
        return NextResponse.redirect(`${origin}/?error=supabase-not-configured`);
    }

    if (code) {
        const supabase = await supabaseServer();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`);
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/?error=auth-code-error`);
}
