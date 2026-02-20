"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";

// Type definition matching the new API response
type ForensicsResult = {
    fileName?: string;
    verdict: "MATCH" | "MISMATCH" | "NO_METADATA" | "SUSPICIOUS" | "OCR_MATCH" | "OCR_MISMATCH";
    metadata: {
        dateOriginal: string | null;
        gps: { lat: number; lng: number } | null;
        device: string | null;
        ocrTime?: string | null;
    };
    details: string[];
};

export default function AlibiVerifier() {
    const [claimedTime, setClaimedTime] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<ForensicsResult[]>([]);
    const [error, setError] = useState<string | null>(null);

    function onPickFiles(pickedFiles: FileList | null) {
        if (!pickedFiles) return;
        setFiles(Array.from(pickedFiles));
        setResults([]); // Clear previous results
    }

    async function analyze() {
        if (files.length === 0 || !claimedTime) return;

        setIsLoading(true);
        setError(null);
        setResults([]);

        try {
            const formData = new FormData();
            files.forEach(file => {
                formData.append("files", file);
            });
            formData.append("claimedTime", claimedTime);

            const res = await fetch("/api/alibi/analyze", {
                method: "POST",
                body: formData,
            });

            if (!res.ok) {
                const json = await res.json();
                throw new Error(json.error || "Falha na análise");
            }

            const data = await res.json();
            // API returns { results: ForensicsResult[] }
            setResults(data.results || []);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erro desconhecido");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <AppShell>
            <PageHeader
                title="Álibi"
                subtitle="Verificação Forense"
                backHref="/dashboard"
                action={
                    <button type="button" className="text-primary/60" aria-label="Ajuda">
                        <span className="material-icons-round">help_outline</span>
                    </button>
                }
            />

            <main className="pt-4 px-6 space-y-6 pb-20">
                <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
                    <div className="flex items-start justify-between gap-4 mb-6">
                        <div className="min-w-0">
                            <h2 className="text-lg font-bold tracking-tight">Validar Prova</h2>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Verifique múltiplas fotos ou prints de uma vez.
                            </p>
                        </div>
                        <div className="p-2 bg-primary/5 rounded-full text-primary">
                            <span className="material-icons-round">gavel</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="claimed-time" className="block text-xs font-semibold text-slate-500 mb-2">Horário Alegado</label>
                            <input
                                id="claimed-time"
                                type="datetime-local"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                                value={claimedTime}
                                onChange={(e) => setClaimedTime(e.target.value)}
                            />
                        </div>

                        <div>
                            <label htmlFor="evidence-files" className="block text-xs font-semibold text-slate-500 mb-2">Evidências (Fotos/Prints)</label>
                            <div className="group block cursor-pointer">
                                <input
                                    id="evidence-files"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={(e) => onPickFiles(e.target.files)}
                                />
                                <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 transition group-hover:border-primary/30">
                                    {files.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center text-center py-6">
                                            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
                                                <span className="material-icons-round">add_photo_alternate</span>
                                            </div>
                                            <p className="text-sm font-bold">Carregar Fotos</p>
                                            <p className="text-[11px] text-slate-500 mt-1">Suporta Prints e Fotos Originais</p>
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <div className="flex flex-col items-center gap-2 text-primary mb-2">
                                                <span className="material-icons-round text-3xl">collections</span>
                                                <span className="text-sm font-bold">{files.length} arquivos selecionados</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(ev) => {
                                                    ev.preventDefault();
                                                    setFiles([]);
                                                    setResults([]);
                                                }}
                                                className="text-xs font-bold text-slate-500 hover:text-primary transition-colors underline"
                                            >
                                                Limpar seleção
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={analyze}
                            disabled={isLoading || files.length === 0 || !claimedTime}
                            className="w-full h-12 bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <span className="material-icons-round animate-spin">sync</span>
                                    Analisando {files.length} arquivos...
                                </>
                            ) : (
                                <>
                                    <span className="material-icons-round">search</span>
                                    Verificar Áibi
                                </>
                            )}
                        </button>

                        {error && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                                {error}
                            </div>
                        )}
                    </div>
                </section>

                {results.length > 0 && (
                    <section className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
                        <h3 className="text-sm font-bold ml-1">Resultados da Análise</h3>
                        {results.map((res, idx) => (
                            <div key={idx} className={`rounded-xl p-5 shadow-sm border-l-4 bg-white ${res.verdict.includes("MATCH") && !res.verdict.includes("MISMATCH") ? "border-emerald-500" :
                                res.verdict.includes("MISMATCH") ? "border-rose-500" :
                                    "border-slate-400"
                                }`}>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 truncate max-w-[200px]">
                                        {res.fileName}
                                    </span>
                                    {res.verdict.includes("OCR") && (
                                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[9px] font-bold uppercase">
                                            Via OCR
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-3 mb-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${res.verdict.includes("MATCH") && !res.verdict.includes("MISMATCH") ? "bg-emerald-100 text-emerald-600" :
                                        res.verdict.includes("MISMATCH") ? "bg-rose-100 text-rose-600" :
                                            "bg-slate-100 text-slate-600"
                                        }`}>
                                        <span className="material-icons-round text-xl">
                                            {res.verdict.includes("MATCH") && !res.verdict.includes("MISMATCH") ? "check_circle" :
                                                res.verdict.includes("MISMATCH") ? "cancel" : "help"}
                                        </span>
                                    </div>
                                    <div>
                                        <h4 className={`text-base font-bold leading-tight ${res.verdict.includes("MATCH") && !res.verdict.includes("MISMATCH") ? "text-emerald-700" :
                                            res.verdict.includes("MISMATCH") ? "text-rose-700" :
                                                "text-slate-700"
                                            }`}>
                                            {res.verdict === "MATCH" || res.verdict === "OCR_MATCH" ? "Confirmado" :
                                                res.verdict === "MISMATCH" || res.verdict === "OCR_MISMATCH" ? "Divergência" :
                                                    "Inconclusivo"}
                                        </h4>
                                    </div>
                                </div>

                                <div className="space-y-1.5 pl-1">
                                    {res.details.map((detail, i) => (
                                        <p key={i} className="text-xs text-slate-600 leading-relaxed flex gap-2">
                                            <span className="text-slate-300 transform translate-y-px">•</span>
                                            {detail}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </section>
                )}
            </main>
        </AppShell>
    );
}
