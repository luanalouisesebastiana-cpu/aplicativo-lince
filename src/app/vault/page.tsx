"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import type { EvidenceItem, EvidenceListResponse } from "@/lib/types";
import {
    cacheEvidenceListFromApi,
    createLocalEvidence,
    flushEvidenceOutbox,
    queueEvidence,
    readEvidenceCache,
    upsertEvidenceCache,
} from "@/lib/offline/evidence";

export default function Vault() {
    const [items, setItems] = useState<EvidenceItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hint, setHint] = useState<string | null>(null);

    // Carrega os dados reais ao abrir a página
    useEffect(() => {
        // Try to show something instantly.
        const cached = readEvidenceCache();
        if (cached.length) setItems(cached);

        refreshEvidence();

        const onOnline = () => {
            setHint(null);
            flushEvidenceOutbox().finally(() => refreshEvidence());
        };
        window.addEventListener("online", onOnline);
        return () => window.removeEventListener("online", onOnline);
    }, []);

    async function refreshEvidence() {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/evidence", { cache: "no-store" });
            if (!res.ok) throw new Error("Falha ao carregar");
            const json = (await res.json()) as EvidenceListResponse;
            const list = Array.isArray(json.items) ? json.items : [];
            setItems(list);
            cacheEvidenceListFromApi({ items: list });
            setHint(null);
        } catch (err) {
            const cached = readEvidenceCache();
            if (cached.length) {
                setItems(cached);
                setHint("Offline: mostrando itens em cache");
            } else {
                setError(err instanceof Error ? err.message : "Erro inesperado");
            }
        } finally {
            setIsLoading(false);
        }
    }

    async function addQuickNote() {
        try {
            const res = await fetch("/api/evidence", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    kind: "note",
                    title: "Anotação rápida",
                    content: "Registro salvo no cofre.",
                }),
            });
            if (!res.ok) throw new Error("Falha ao salvar");
            await refreshEvidence();
        } catch {
            // Offline fallback: store locally and queue for sync.
            const body = {
                kind: "note" as const,
                title: "Anotação rápida",
                content: "Registro salvo no cofre.",
            };
            const local = createLocalEvidence(body);
            upsertEvidenceCache(local);
            setItems((prev) => [local, ...prev]);
            queueEvidence(body);
            setHint("Sem internet: anotação salva localmente (vai sincronizar quando voltar)");
            setError(null);
        }
    }



    function formatDate(iso: string) {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    }



    return (
        <AppShell>
            <PageHeader
                title="Cofre"
                subtitle="Evidencias"
                backHref="/dashboard"
                action={
                    <button type="button" className="text-primary/60" aria-label="Protecao">
                        <span className="material-icons-round">verified_user</span>
                    </button>
                }
            />
            {/* Security Banner */}
            <div className="px-4 pt-4">
                <div className="bg-primary/10 border border-primary/20 rounded-xl p-3 flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary rounded-full p-1.5 flex items-center justify-center">
                            <span className="material-icons-round text-white text-sm">fingerprint</span>
                        </div>
                        <div>
                            <p className="text-[13px] font-medium text-primary">Proteção Biométrica Ativa</p>
                            <p className="text-[11px] text-slate-400">Somente você pode acessar este cofre</p>
                        </div>
                    </div>
                    <span className="material-icons-round text-primary/60 text-lg">verified_user</span>
                </div>
            </div>

            {/* Content Grid */}
            <main className="px-4 pb-32">
                <div className="grid grid-cols-2 gap-3">
                    {isLoading && (
                        <>
                            <div className="bg-white rounded-xl overflow-hidden border border-slate-100 p-3 shadow-sm">
                                <div className="aspect-square rounded-lg bg-slate-100 animate-pulse" />
                                <div className="mt-3 h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
                                <div className="mt-2 h-2 w-1/2 bg-slate-100 rounded animate-pulse" />
                            </div>
                            <div className="bg-white rounded-xl overflow-hidden border border-slate-100 p-3 shadow-sm">
                                <div className="aspect-square rounded-lg bg-slate-100 animate-pulse" />
                                <div className="mt-3 h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
                                <div className="mt-2 h-2 w-1/2 bg-slate-100 rounded animate-pulse" />
                            </div>
                        </>
                    )}

                    {!isLoading && items.length === 0 && (
                        <div className="col-span-2 bg-white rounded-xl border border-slate-100 p-5 text-center shadow-sm">
                            <p className="text-sm font-semibold text-slate-800">Seu cofre está vazio.</p>
                            <p className="mt-1 text-xs text-slate-500">Toque no + para salvar uma anotação rápida.</p>
                        </div>
                    )}

                    {!isLoading &&
                        items.map((item) => (
                            <Link
                                key={item.id}
                                href={`/vault/${item.id}`}
                                className="block bg-white rounded-xl overflow-hidden border border-slate-100 relative shadow-sm active:scale-[0.99] transition-transform"
                            >
                                {item.kind === "image" && (
                                    <div className="aspect-[3/4] bg-slate-100 relative">
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <span className="material-icons-round text-slate-400 text-4xl">photo_library</span>
                                        </div>
                                    </div>
                                )}

                                {item.kind === "audio" && (
                                    <div className="p-4 flex flex-col justify-between h-[140px]">
                                        <div className="flex justify-between items-start">
                                            <div className="bg-primary/10 p-2 rounded-lg text-primary">
                                                <span className="material-icons-round text-xl">mic</span>
                                            </div>
                                            <span className="text-[10px] text-slate-400">00:30</span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase truncate block">{item.title}</span>
                                            <div className="h-4 flex items-end gap-0.5 mt-2">
                                                <div className="w-1 h-3 bg-primary/40 rounded-full"></div>
                                                <div className="w-1 h-4 bg-primary rounded-full"></div>
                                                <div className="w-1 h-2 bg-primary/60 rounded-full"></div>
                                                <div className="w-1 h-5 bg-primary rounded-full"></div>
                                                <div className="w-1 h-3 bg-primary/40 rounded-full"></div>
                                                <div className="w-1 h-4 bg-primary rounded-full"></div>
                                            </div>
                                            <p className="text-[10px] text-slate-400 mt-2">{formatDate(item.createdAt)}</p>
                                        </div>
                                    </div>
                                )}

                                {item.kind === "note" && (
                                    <div className="h-[180px] bg-slate-50 relative p-4 flex flex-col justify-center items-center text-center">
                                        <span className="material-icons-round text-primary/40 text-4xl mb-2">description</span>
                                        <span className="text-[11px] font-bold text-slate-600 truncate w-full">{item.title}</span>
                                        <p className="text-[10px] text-slate-500 mt-2 break-words">
                                            {item.content || "(sem conteúdo)"}
                                        </p>
                                    </div>
                                )}

                                {item.kind !== "audio" && (
                                    <div className="p-3">
                                        <div className="flex items-center justify-between mb-1 gap-3">
                                            <span className="text-[11px] font-bold text-slate-700 truncate">{item.title}</span>
                                            <span className="material-icons-round text-[14px] text-primary flex-none">
                                                {item.kind === "image" ? "image" : "screenshot"}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-slate-500">{formatDate(item.createdAt)}</p>
                                    </div>
                                )}
                            </Link>
                        ))}
                </div>

                {error && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                        {error}
                    </div>
                )}

                {hint && !error ? (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                        {hint}
                    </div>
                ) : null}
            </main>

            {/* Floating Action Button */}
            <button
                type="button"
                onClick={addQuickNote}
                className="fixed right-6 bottom-32 w-14 h-14 bg-primary rounded-full shadow-lg shadow-primary/30 flex items-center justify-center text-white z-40 active:scale-[0.98] transition-transform"
                aria-label="Adicionar"
            >
                <span className="material-icons-round text-3xl">add</span>
            </button>

        </AppShell>
    );
}
