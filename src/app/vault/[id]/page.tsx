"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import type { ApiErrorResponse, EvidenceItem } from "@/lib/types";
import { readEvidenceCache, removeFromEvidenceCache, upsertEvidenceCache } from "@/lib/offline/evidence";

type ApiResponse = { item: EvidenceItem } | ApiErrorResponse;

export default function VaultItemPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [item, setItem] = useState<EvidenceItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const title = useMemo(() => item?.title || "Evidência", [item]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        // If it's a local-only item, load from cache.
        if (id.startsWith("local-")) {
          const cached = readEvidenceCache().find((it) => it.id === id) ?? null;
          if (!alive) return;
          setItem(cached);
          setIsLoading(false);
          return;
        }

        const res = await fetch(`/api/evidence/${id}`, { cache: "no-store" });
        const json = (await res.json()) as ApiResponse;
        if (!res.ok) {
          const msg = (json as ApiErrorResponse)?.error || "Falha ao carregar";
          throw new Error(msg);
        }
        if (!alive) return;
        const ok = json as { item: EvidenceItem };
        setItem(ok.item);
        upsertEvidenceCache(ok.item);
      } catch (e) {
        if (!alive) return;
        const cached = readEvidenceCache().find((it) => it.id === id) ?? null;
        if (cached) {
          setItem(cached);
          setError("Offline: mostrando item em cache");
        } else {
          setError(e instanceof Error ? e.message : "Erro inesperado");
        }
      } finally {
        if (!alive) return;
        setIsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  async function onDelete() {
    if (!id) return;
    setIsDeleting(true);
    setError(null);
    try {
      if (id.startsWith("local-")) {
        removeFromEvidenceCache(id);
        router.push("/vault");
        return;
      }
      const res = await fetch(`/api/evidence/${id}`, { method: "DELETE" });
      const json = (await res.json()) as ApiResponse;
      if (!res.ok) {
        const msg = (json as ApiErrorResponse)?.error || "Falha ao deletar";
        throw new Error(msg);
      }
      removeFromEvidenceCache(id);
      router.push("/vault");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao deletar");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell>
      <PageHeader title={title} subtitle="Detalhe" backHref="/vault" />

      <main className="px-6 pt-4 space-y-6">
        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          {isLoading ? (
            <div className="text-sm text-slate-500">Carregando...</div>
          ) : item ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{item.kind}</p>
                  <h2 className="text-lg font-bold tracking-tight break-words">{item.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(item.createdAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="p-2 bg-primary/5 rounded-full text-primary flex-none">
                  <span className="material-icons-round">inventory_2</span>
                </div>
              </div>

              {item.content ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 whitespace-pre-wrap break-words">
                  {item.content}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  (Sem conteúdo)
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/vault")}
                  className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold active:scale-[0.98] transition"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={isDeleting}
                  className="flex-1 h-11 rounded-xl bg-rose-600 text-white font-semibold shadow-lg shadow-rose-600/20 active:scale-[0.98] transition disabled:opacity-50"
                >
                  {isDeleting ? "Deletando..." : "Excluir"}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-500">Nada encontrado.</div>
          )}

          {error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
        </section>
      </main>
    </AppShell>
  );
}
