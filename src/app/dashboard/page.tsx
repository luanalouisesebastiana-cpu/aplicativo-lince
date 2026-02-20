"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSafeMode } from "@/context/SafeModeContext";
import SafeModeManagerModal from "@/components/SafeMode/SafeModeManagerModal";
import AppShell from "@/components/AppShell";
import { useHydrated } from "@/lib/hooks/useHydrated";

export default function Dashboard() {
    const { enableSafeMode, safetyCode, disguiseEnabled } = useSafeMode();
    const hydrated = useHydrated();
    const [isManagerOpen, setIsManagerOpen] = useState(false);
    const [stats, setStats] = useState({ clarity: null as number | null, count: 0 });

    const hasSafetyCode = hydrated && Boolean(safetyCode);

    // Fetch stats on mount
    useEffect(() => {
        fetch("/api/stats/clarity")
            .then(res => res.json())
            .then(data => {
                if (data.clarity !== undefined) setStats(data);
            })
            .catch(err => console.error("Failed to fetch stats", err));
    }, []);


    const handleSafeModeClick = () => {
        // LOGIC REQUESTED BY USER:
        // 1. If Disguise is DISABLED: Go to Manager (to enable/configure)
        // 2. If Disguise is ENABLED: Go to Calculator (Lock)
        if (!disguiseEnabled || !hasSafetyCode) {
            setIsManagerOpen(true);
        } else {
            enableSafeMode();
        }
    };

    return (
        <AppShell>
            <SafeModeManagerModal
                isOpen={isManagerOpen}
                onClose={() => setIsManagerOpen(false)}
            />
            {/* Top Bar (stitch) */}
            <header className="sticky top-0 z-50 bg-background-light/80 backdrop-blur-xl px-6 pt-[calc(3rem+var(--safe-top))] pb-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 flex-none overflow-hidden">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-soft-lavender to-millennial-pink" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold truncate">
                            Dashboard
                        </p>
                        <h1 className="text-lg font-bold truncate">Meus Sinais</h1>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleSafeModeClick}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all active:scale-95 border ${hydrated && disguiseEnabled
                            ? "border-transparent bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                            : hasSafetyCode
                                ? "bg-white border-slate-200 text-slate-700 shadow-sm hover:bg-slate-50"
                                : "bg-primary/5 border-primary/10 text-primary hover:bg-primary/10"
                        }`}
                    aria-label="Ativar Modo Camuflagem"
                >
                    <span className={`material-icons-round text-xl leading-none ${hydrated && disguiseEnabled ? "text-emerald-600" : ""}`}>
                        {hydrated && disguiseEnabled ? "visibility" : (hasSafetyCode ? "visibility_off" : "theater_comedy")}
                    </span>
                    <span className="text-xs font-semibold">
                        {hydrated && disguiseEnabled ? "Camuflar" : (hasSafetyCode ? "Camuflar" : "Criar Senha")}
                    </span>
                </button>
            </header>

            <main className="px-6 space-y-8 mt-4 select-none">
                {/* Clarity Level Card */}
                <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-500 mb-1">Nível de Clareza</h2>
                            <p className="text-3xl font-bold tracking-tight">
                                {stats.clarity !== null ? `${stats.clarity}%` : "..."} <span className="text-xs font-medium text-emerald-500">{stats.count > 0 ? `${stats.count} análises` : "Novo"}</span>
                            </p>
                        </div>
                        <div className="p-2 bg-primary/5 rounded-full">
                            <span className="material-icons-round text-primary">insights</span>
                        </div>
                    </div>
                    <div className="h-24 flex items-end justify-between gap-2 relative">
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                            <div className="border-t border-slate-300 w-full h-0"></div>
                            <div className="border-t border-slate-300 w-full h-0"></div>
                        </div>
                        <div className="flex-1 bg-primary/20 rounded-t-full h-1/2"></div>
                        <div className="flex-1 bg-primary/30 rounded-t-full h-2/3"></div>
                        <div className="flex-1 bg-primary/20 rounded-t-full h-2/5"></div>
                        <div className="flex-1 bg-primary/40 rounded-t-full h-3/4"></div>
                        <div className="flex-1 bg-primary/50 rounded-t-full h-3/5"></div>
                        <div className="flex-1 bg-primary rounded-t-full h-5/6"></div>
                        <div className="flex-1 bg-primary/70 rounded-t-full h-4/5"></div>
                    </div>
                    <div className="flex justify-between mt-3 text-[10px] text-slate-400 font-medium px-1">
                        <span>SEG</span>
                        <span>TER</span>
                        <span>QUA</span>
                        <span>QUI</span>
                        <span>SEX</span>
                        <span>SAB</span>
                        <span>DOM</span>
                    </div>
                </section>

                {/* Quick Action Grid */}
                <section>
                    <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                        Ferramentas Rápidas
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <Link
                            href="/detector"
                            className="bg-white p-5 rounded-lg border border-slate-100 shadow-sm flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                            <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center mb-3 text-primary">
                                <span className="material-icons-round text-2xl">psychology</span>
                            </div>
                            <p className="text-sm font-bold">Analisar Conversa</p>
                            <p className="text-[10px] text-slate-500 mt-1">Detector Gaslighting</p>
                        </Link>
                        <Link
                            href="/alibi"
                            className="bg-white p-5 rounded-lg border border-slate-100 shadow-sm flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                            <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center mb-3 text-indigo-600">
                                <span className="material-icons-round text-2xl">verified_user</span>
                            </div>
                            <p className="text-sm font-bold">Checar Álibi</p>
                            <p className="text-[10px] text-slate-500 mt-1">Validação Cruzada</p>
                        </Link>
                        <Link
                            href="/vault"
                            className="bg-white p-5 rounded-lg border border-slate-100 shadow-sm flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                            <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mb-3 text-amber-600">
                                <span className="material-icons-round text-2xl">inventory_2</span>
                            </div>
                            <p className="text-sm font-bold">Cofre Evidências</p>
                            <p className="text-[10px] text-slate-500 mt-1">Privado</p>
                        </Link>
                        <Link
                            href="/reverse-search"
                            className="bg-white p-5 rounded-lg border border-slate-100 shadow-sm flex flex-col items-center text-center active:scale-95 transition-transform"
                        >
                            <div className="w-14 h-14 bg-teal-100 rounded-full flex items-center justify-center mb-3 text-teal-600">
                                <span className="material-icons-round text-2xl">image_search</span>
                            </div>
                            <p className="text-sm font-bold">Busca Reversa</p>
                            <p className="text-[10px] text-slate-500 mt-1">Imagens e Perfis</p>
                        </Link>
                    </div>
                </section>

                {/* Recent Insights */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                            Insights Recentes
                        </h3>
                        <Link href="/insights" className="text-xs font-bold text-primary">
                            Ver todos
                        </Link>
                    </div>
                    <div className="space-y-3">
                        <div className="bg-white p-4 rounded-lg border border-slate-100 flex gap-4">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                <span className="material-icons-round text-xl">auto_awesome</span>
                            </div>
                            <div className="flex-grow min-w-0">
                                <div className="flex items-center justify-between mb-1 gap-3">
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-tight">
                                        Padrão Identificado
                                    </span>
                                    <span className="text-[10px] text-slate-400 flex-none">Hoje, 14:20</span>
                                </div>
                                <p className="text-xs font-medium text-slate-700 leading-snug break-words">
                                    Inconsistência linguística detectada em 3 mensagens consecutivas.
                                </p>
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-lg border border-slate-100 flex gap-4">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                                <span className="material-icons-round text-xl">lock</span>
                            </div>
                            <div className="flex-grow min-w-0">
                                <div className="flex items-center justify-between mb-1 gap-3">
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-tight">
                                        Evidência Salva
                                    </span>
                                    <span className="text-[10px] text-slate-400 flex-none">Ontem</span>
                                </div>
                                <p className="text-xs font-medium text-slate-700 leading-snug break-words">
                                    Uma anotação foi adicionada ao cofre seguro.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <div className="fixed bottom-24 left-0 right-0 text-center pointer-events-none">
                <p className="text-[8px] text-slate-300 font-display">System OS v4.2.1-lince</p>
            </div>
        </AppShell>
    );
}
