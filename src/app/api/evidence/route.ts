import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import type { ApiErrorResponse, CreateEvidenceBody, EvidenceKind, EvidenceListResponse } from "@/lib/types";

export const runtime = "nodejs";

function asEvidenceKind(value: unknown): EvidenceKind | null {
  return value === "image" || value === "audio" || value === "note" ? value : null;
}

function badRequest(message: string) {
  return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 400 });
}

export async function GET() {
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
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    const items = (data ?? []).map((row) => ({
      id: row.id as string,
      kind: asEvidenceKind(row.kind) ?? "note",
      title: row.title as string,
      content: (row.content as string | null) ?? undefined,
      createdAt: row.created_at as string,
    }));

    return NextResponse.json<EvidenceListResponse>({ items });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro inesperado";
    return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: CreateEvidenceBody;
  try {
    body = (await req.json()) as CreateEvidenceBody;
  } catch {
    return badRequest("JSON inválido");
  }

  const kind = body?.kind;
  const title = body?.title;
  const content = body?.content;

  if (kind !== "image" && kind !== "audio" && kind !== "note") {
    return badRequest("Campo 'kind' inválido");
  }

  if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 80) {
    return badRequest("Campo 'title' deve ter entre 2 e 80 caracteres");
  }

  if (content !== undefined && typeof content !== "string") {
    return badRequest("Campo 'content' deve ser string");
  }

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
      .insert({
        user_id: user.id,
        kind,
        title: title.trim(),
        content: typeof content === "string" ? content.trim() : null,
      })
      .select("id, kind, title, content, created_at")
      .single();

    if (error) throw new Error(error.message);

    const item = {
      id: data.id as string,
      kind: asEvidenceKind(data.kind) ?? kind,
      title: data.title as string,
      content: (data.content as string | null) ?? undefined,
      createdAt: data.created_at as string,
    };

    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro inesperado";
    return NextResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
  }
}
