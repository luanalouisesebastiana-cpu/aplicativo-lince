"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import type { ApiErrorResponse, EvidenceItem, EvidenceListResponse } from "@/lib/types";
import { cacheEvidenceListFromApi, readEvidenceCache } from "@/lib/offline/evidence";

function isReverseSearchItem(item: EvidenceItem) {
  if (item.kind !== "note") return false;
  return item.title.toLowerCase().startsWith("busca reversa");
}

export default function ReverseSearchHistoryPage() {
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const cached = readEvidenceCache();
        if (cached.length) setItems(cached.filter(isReverseSearchItem));

        const res = await fetch("/api/evidence", { cache: "no-store" });
        const json = (await res.json()) as EvidenceListResponse | ApiErrorResponse;
        if (!res.ok) {
          const msg = (json as ApiErrorResponse)?.error || "Falha ao carregar";
          throw new Error(msg);
        }
        if (!alive) return;
        const list = (json as EvidenceListResponse).items ?? [];
        cacheEvidenceListFromApi({ items: list });
        setItems(list.filter(isReverseSearchItem));
      } catch (e) {
        if (!alive) return;
        const cached = readEvidenceCache();
        if (cached.length) {
          setItems(cached.filter(isReverseSearchItem));
          setError("Offline: mostrando itens em cache");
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
  }, []);

  const empty = useMemo(() => !isLoading && !error && items.length === 0, [isLoading, error, items.length]);

  return (
    <AppShell>
      <PageHeader title="Busca Reversa" subtitle="Historico" backHref="/reverse-search" />

      <main className="px-6 pt-4 space-y-6">
        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">Itens Salvos</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Itens criados na Busca Reversa (OCR/perfil) e salvos no Cofre.
              </p>
            </div>
            <div className="p-2 bg-primary/5 rounded-full text-primary">
              <span className="material-icons-round">history</span>
            </div>
          </div>

          {isLoading ? <p className="mt-4 text-sm text-slate-500">Carregando...</p> : null}
          {error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          {empty ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
              <p className="text-sm font-semibold text-slate-700">Nada salvo ainda.</p>
              <p className="text-xs text-slate-500 mt-1">Volte na Busca Reversa e use &quot;Salvar no Cofre&quot;.</p>
              <Link
                href="/reverse-search"
                className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-white font-semibold shadow-lg shadow-primary/20 active:scale-[0.98] transition"
              >
                Abrir Busca Reversa
              </Link>
            </div>
          ) : null}
        </section>

        {items.length > 0 ? (
          <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                Lista
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{items.length}</span>
            </div>

            <div className="mt-4 space-y-3">
              {items.map((it) => (
                <Link
                  key={it.id}
                  href={`/vault/${it.id}`}
                  className="block bg-slate-50 border border-slate-100 rounded-xl p-4 active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{it.title}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {new Date(it.createdAt).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span className="material-icons-round text-slate-400">chevron_right</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </AppShell>
  );
}
