"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import { createLocalEvidence, queueEvidence, upsertEvidenceCache } from "@/lib/offline/evidence";

type AnalysisResult = {
  ok: true;
  risk: number;
  label: "Baixo" | "Moderado" | "Alto";
  hints: string[];
  provider: "opencode" | "longcat" | "ollama" | "heuristic";
};

function providerLabel(provider: AnalysisResult["provider"]) {
  if (provider === "opencode") return "Kimi";
  if (provider === "longcat") return "LongCat";
  if (provider === "ollama") return "IA local";
  return "Heurística";
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/pdf",
];

const ACCEPT_STRING = "image/png,image/jpeg,image/jpg,image/webp,application/pdf";

function isAcceptedFile(file: File): boolean {
  return ACCEPTED_TYPES.includes(file.type);
}

export default function DetectorPage() {
  const [mode, setMode] = useState<"text" | "upload">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "ocr" | "analysis">("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isMounted, setIsMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    try {
      const prefill = sessionStorage.getItem("lince_prefill_detector_text");
      if (prefill && !text.trim()) {
        setMode("text");
        setText(prefill);
      }
      sessionStorage.removeItem("lince_prefill_detector_text");
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const risk = clamp(result?.risk ?? 0, 0, 100);
  const riskHeadline = useMemo(() => {
    if (!result) return "Aguardando análise";
    if (risk < 35) return "Sem alerta crítico";
    if (risk < 70) return "Atenção";
    return "Sinais Fortes";
  }, [result, risk]);

  /* ── Abrir seletor de arquivo via ref ── */
  function openFilePicker() {
    fileInputRef.current?.click();
  }

  /* ── Quando o usuario seleciona via input ── */
  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    if (f) pickFileAndAnalyze(f);
    // Reset para permitir re-selecionar o mesmo arquivo
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  /* ── Selecionar arquivo + iniciar analise automatica ── */
  function pickFileAndAnalyze(f: File) {
    if (!isAcceptedFile(f)) {
      setError("Formato não suportado. Envie PNG, JPG, WebP ou PDF.");
      return;
    }

    // Limpar estado anterior
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFile(f);
    setError(null);
    setResult(null);

    // Preview para imagens, nada para PDF
    if (f.type.startsWith("image/")) {
      setFilePreviewUrl(URL.createObjectURL(f));
    } else {
      setFilePreviewUrl(null);
    }

    // Forçar modo upload
    setMode("upload");

    // IA analisa automaticamente
    runAnalysis(f);
  }

  /* ── Limpar arquivo selecionado ── */
  function clearFile() {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFile(null);
    setFilePreviewUrl(null);
    setResult(null);
    setError(null);
  }

  /* ── Drag & Drop handlers ── */
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) pickFileAndAnalyze(f);
  }

  /* ── Analise principal (OCR + IA) ── */
  async function runAnalysis(overrideFile?: File) {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setPhase("idle");

    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        throw new Error("Você está offline. Conecte à internet para rodar OCR/análise.");
      }

      let effectiveText = text;
      const activeFile = overrideFile ?? file;

      if (activeFile) {
        // Modo arquivo: extrair texto via OCR
        setPhase("ocr");

        const form = new FormData();
        form.append("file", activeFile);
        const ocrRes = await fetch("/api/ocr", { method: "POST", body: form });
        const ocrJson = (await ocrRes.json()) as unknown;

        if (!ocrRes.ok) {
          const maybeErr = ocrJson as { error?: unknown };
          throw new Error(
            typeof maybeErr?.error === "string"
              ? maybeErr.error
              : "Falha ao ler o arquivo (OCR)."
          );
        }

        const ok = ocrJson as { text?: unknown };
        const extracted = typeof ok.text === "string" ? ok.text : "";

        if (extracted.trim().length < 5) {
          throw new Error(
            "Não consegui extrair texto suficiente. Tente recortar a imagem ou use o modo texto."
          );
        }

        effectiveText = extracted;
        setText(extracted);
      } else if (mode === "text") {
        if (effectiveText.trim().length < 5) {
          throw new Error("Digite pelo menos 5 caracteres para analisar.");
        }
      }

      // Enviar para IA
      setPhase("analysis");
      const res = await fetch("/api/analysis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: effectiveText }),
      });
      const json = (await res.json()) as unknown;

      if (!res.ok) {
        const maybeErr = json as { error?: unknown };
        throw new Error(
          typeof maybeErr?.error === "string" ? maybeErr.error : "Falha na análise"
        );
      }

      setResult(json as AnalysisResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado");
    } finally {
      setIsLoading(false);
      setPhase("idle");
    }
  }

  /* ── Salvar no cofre ── */
  async function saveResult() {
    if (!result) return;
    const title = `Insight: Detector (${result.label})`;
    const content =
      `Risco: ${risk}% (${result.label})\n` +
      `Fonte: ${providerLabel(result.provider)}\n\n` +
      `Sugestões:\n- ${result.hints.slice(0, 3).join("\n- ")}\n\n` +
      `Trecho analisado (resumo):\n${text.trim().slice(0, 500)}${text.trim().length > 500 ? "..." : ""}`;

    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "note", title, content }),
      });
      const json = (await res.json()) as unknown;
      if (!res.ok) {
        const maybeErr = json as { error?: unknown };
        throw new Error(
          typeof maybeErr?.error === "string" ? maybeErr.error : "Falha ao salvar no cofre"
        );
      }
    } catch {
      const body = { kind: "note" as const, title, content };
      const local = createLocalEvidence(body);
      upsertEvidenceCache(local);
      queueEvidence(body);
      setError("Sem internet: insight salvo localmente (vai sincronizar quando voltar)");
    } finally {
      setIsSaving(false);
    }
  }

  /* ═══════ JSX ═══════ */
  return (
    <AppShell>
      <PageHeader
        title="Detector"
        subtitle="Gaslighting"
        backHref="/dashboard"
        action={
          <button type="button" className="text-primary/60" aria-label="Ajuda">
            <span className="material-icons-round">help_outline</span>
          </button>
        }
      />

      <main
        className="px-6 pt-4 space-y-6"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* ── Overlay de drag global ── */}
        {isDragging && (
          <div className="fixed inset-0 z-50 bg-primary/10 backdrop-blur-sm flex items-center justify-center pointer-events-none">
            <div className="bg-white rounded-2xl shadow-2xl p-10 flex flex-col items-center gap-4 animate-pulse">
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <span className="material-icons-round text-4xl">file_download</span>
              </div>
              <p className="text-lg font-bold text-primary">Solte o arquivo aqui</p>
              <p className="text-xs text-slate-500">PNG, JPG, WebP ou PDF</p>
            </div>
          </div>
        )}

        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          {/* Input escondido — ativado pelo ref (apenas no cliente para evitar hydration mismatch) */}
          {isMounted && (
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT_STRING}
              className="hidden"
              onChange={handleFileInputChange}
            />
          )}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">Análise de Conversa</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Cole o texto, suba um print/foto/PDF ou arraste e solte. A IA analisa automaticamente.
              </p>
            </div>
            <div className="p-2 bg-primary/5 rounded-full text-primary">
              <span className="material-icons-round">psychology</span>
            </div>
          </div>

          {/* ── Tabs: Texto / Upload ── */}
          <div className="mt-4 flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`flex-1 py-2.5 text-center text-sm font-bold rounded-lg transition-all ${mode === "text"
                ? "bg-white text-primary shadow-sm"
                : "text-slate-600"
                }`}
            >
              Colar texto
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("upload");
                // Se nao tem arquivo, ja abre o seletor
                if (!file) setTimeout(() => openFilePicker(), 150);
              }}
              className={`flex-1 py-2.5 text-center text-sm font-bold rounded-lg transition-all ${mode === "upload"
                ? "bg-white text-primary shadow-sm"
                : "text-slate-600"
                }`}
            >
              Subir arquivo
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {mode === "text" ? (
              /* ── Modo Texto ── */
              <div>
                <label htmlFor="detector-text" className="block text-xs font-semibold text-slate-500 mb-2">
                  Texto
                </label>
                <textarea
                  id="detector-text"
                  className="w-full min-h-[160px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                  placeholder="Cole aqui a conversa (sem dados sensíveis)."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
            ) : (
              /* ── Modo Upload ── */
              <div>
                {!file ? (
                  /* Zona de clique / drop */
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className={`w-full rounded-xl border-2 border-dashed p-4 transition-all cursor-pointer text-left ${isDragging
                      ? "border-primary bg-primary/5 scale-[1.02]"
                      : "border-slate-200 bg-slate-50 hover:border-primary/30 hover:bg-primary/[0.02]"
                      }`}
                  >
                    <div className="flex flex-col items-center justify-center text-center py-8">
                      <div
                        className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors ${isDragging
                          ? "bg-primary/20 text-primary"
                          : "bg-primary/10 text-primary"
                          }`}
                      >
                        <span className="material-icons-round text-3xl">
                          {isDragging ? "file_download" : "add_photo_alternate"}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-700">
                        {isDragging
                          ? "Solte o arquivo aqui"
                          : "Toque para selecionar ou arraste aqui"}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-2">
                        Aceita: Fotos, Prints (PNG, JPG, WebP) e PDF
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        A análise começa automaticamente ⚡
                      </p>
                    </div>
                  </button>
                ) : (
                  /* Arquivo selecionado — preview */
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 text-primary min-w-0">
                        <span className="material-icons-round flex-none">
                          {file.type === "application/pdf" ? "picture_as_pdf" : "image"}
                        </span>
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold uppercase tracking-widest block">
                            Selecionado
                          </span>
                          <span className="text-[10px] text-slate-500 truncate block max-w-[200px]">
                            {file.name}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="text-[11px] font-bold text-slate-500 hover:text-rose-500 transition-colors px-2 py-1 flex-none"
                      >
                        Remover
                      </button>
                    </div>

                    {/* Preview de imagem */}
                    {filePreviewUrl && (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={filePreviewUrl}
                          alt="Preview do arquivo"
                          className="w-full h-auto block max-h-[300px] object-contain"
                        />
                      </div>
                    )}

                    {/* Preview de PDF (ícone) */}
                    {!filePreviewUrl && file.type === "application/pdf" && (
                      <div className="flex items-center justify-center py-8 bg-white rounded-lg border border-slate-200">
                        <div className="text-center">
                          <span className="material-icons-round text-5xl text-rose-400">
                            picture_as_pdf
                          </span>
                          <p className="text-xs text-slate-500 mt-3">{file.name}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── Botão de ação ── */}
            {mode === "text" ? (
              <button
                type="button"
                onClick={() => runAnalysis()}
                disabled={isLoading || text.trim().length < 5}
                className="w-full h-12 bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading
                  ? phase === "ocr"
                    ? "Lendo imagem com IA..."
                    : "Analisando..."
                  : "Analisar Texto"}
              </button>
            ) : isLoading ? (
              /* Barra de progresso durante análise automática */
              <div className="w-full h-12 bg-primary/10 text-primary font-semibold rounded-xl flex items-center justify-center gap-3">
                <span className="material-icons-round animate-spin text-lg">sync</span>
                <span className="text-sm">
                  {phase === "ocr" ? "IA lendo o arquivo..." : "Analisando com IA..."}
                </span>
              </div>
            ) : null}

            {/* Re-analisar (upload mode, com arquivo, sem loading) */}
            {mode === "upload" && file && !isLoading && (
              <button
                type="button"
                onClick={() => runAnalysis(file)}
                className="w-full h-10 bg-slate-100 text-slate-600 font-semibold rounded-xl active:scale-[0.98] transition text-sm flex items-center justify-center gap-2"
              >
                <span className="material-icons-round text-base">refresh</span>
                Analisar novamente
              </button>
            )}

            {/* Selecionar outro arquivo */}
            {mode === "upload" && file && !isLoading && (
              <button
                type="button"
                onClick={openFilePicker}
                className="w-full h-10 bg-white border border-slate-200 text-slate-600 font-semibold rounded-xl active:scale-[0.98] transition text-sm flex items-center justify-center gap-2"
              >
                <span className="material-icons-round text-base">folder_open</span>
                Selecionar outro arquivo
              </button>
            )}

            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </div>
            ) : null}
          </div>
        </section>

        {/* ═══ Resultado ═══ */}
        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold">Resultado</h3>
            {result ? (
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Fonte: {providerLabel(result.provider)}
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Aguardando
              </span>
            )}
          </div>

          <div className="mt-3">
            <p
              className={`text-xl font-bold tracking-tight ${!result
                ? "text-slate-700"
                : risk >= 70
                  ? "text-rose-600"
                  : risk >= 35
                    ? "text-amber-600"
                    : "text-emerald-600"
                }`}
            >
              {riskHeadline}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {result
                ? `Risco estimado: ${risk}% (${result.label})`
                : "Envie um texto ou arquivo para analisar."}
            </p>
          </div>

          {result ? (
            <div className="mt-4 grid gap-3">
              {result.hints.slice(0, 3).map((hint, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex gap-3"
                >
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-none">
                    <span className="material-icons-round text-lg">verified_user</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed break-words">
                    {hint}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {result ? (
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={saveResult}
                disabled={isSaving}
                className="flex-1 h-11 rounded-xl bg-primary text-white font-semibold shadow-lg shadow-primary/20 active:scale-[0.98] transition disabled:opacity-50"
              >
                {isSaving ? "Salvando..." : "Salvar no Cofre"}
              </button>
              <Link
                href="/insights"
                className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold flex items-center justify-center active:scale-[0.98] transition"
              >
                Ver Insights
              </Link>
            </div>
          ) : null}
        </section>
      </main>
    </AppShell>
  );
}
