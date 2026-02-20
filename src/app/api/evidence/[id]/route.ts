import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import type { ApiErrorResponse, EvidenceKind } from "@/lib/types";

export const runtime = "nodejs";

function asEvidenceKind(value: unknown): EvidenceKind | null {
  return value === "image" || value === "audio" || value === "note" ? value : null;
}

function notFound() {
  return NextResponse.json<ApiErrorResponse>({ error: "Não encontrado" }, { status: 404 });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      return NextResponse.json<ApiErrorResponse>({ error: "Supabase não configurado" }, { status: 503 });
    }

    const supabase = await supabaseServer();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json<ApiErrorResponse>({ error: "Não autenticado" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("evidence")
      .select("id, kind, title, content, created_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return notFound();

    return NextResponse.json({
      item: {
        id: data.id as string,
        kind: asEvidenceKind(data.kind) ?? "note",
        title: data.title as string,
        content: (data.content as string | null) ?? undefined,
        createdAt: data.created_at as string,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro inesperado";
    return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      return NextResponse.json<ApiErrorResponse>({ error: "Supabase não configurado" }, { status: 503 });
    }

    const supabase = await supabaseServer();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json<ApiErrorResponse>({ error: "Não autenticado" }, { status: 401 });
    }

    const { error, count } = await supabase
      .from("evidence")
      .delete({ count: "exact" })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw new Error(error.message);
    if (!count) return notFound();
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro inesperado";
    return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
  }
}
