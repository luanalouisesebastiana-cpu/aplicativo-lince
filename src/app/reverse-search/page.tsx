"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import type { EvidenceListResponse } from "@/lib/types";
import { cacheEvidenceListFromApi, readEvidenceCache } from "@/lib/offline/evidence";

type HistoryItem = {
  id: string;
  title: string;
  status: "Concluído" | "Suspeito" | "Falha";
  when: string;
};

export default function ReverseSearchPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"image" | "profile">("image");

  const [file, setFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string>("");
  const [profileUrl, setProfileUrl] = useState("");
  const [profileNotes, setProfileNotes] = useState("");
  const [checklist, setChecklist] = useState<string[] | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cached = readEvidenceCache();
        if (cached.length) {
          const items = cached.slice(0, 5).map((it) => {
            const when = new Date(it.createdAt).toLocaleString("pt-BR", {
              day: "2-digit",
              month: "short",
            });
            return {
              id: it.id,
              title: it.title,
              status: "Concluído" as const,
              when,
            };
          });
          setHistory(items);
        }

        const res = await fetch("/api/evidence", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as EvidenceListResponse;
        if (!alive) return;

        cacheEvidenceListFromApi(json);

        const items = (json.items ?? []).slice(0, 5).map((it) => {
          const when = new Date(it.createdAt).toLocaleString("pt-BR", {
            day: "2-digit",
            month: "short",
          });
          return {
            id: it.id,
            title: it.title,
            status: "Concluído" as const,
            when,
          };
        });

        setHistory(items);
      } catch {
        // ignore
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  function onPickFile(f: File | null) {
    setFile(f);
    setExtractedText("");
    setChecklist(null);
    setError(null);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    if (!f) {
      setFilePreviewUrl(null);
      return;
    }
    setFilePreviewUrl(URL.createObjectURL(f));
  }

  async function runOcr() {
    if (!file) return;
    setIsBusy(true);
    setError(null);
    setChecklist(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/ocr", { method: "POST", body: form });
      const json = (await res.json()) as unknown;
      if (!res.ok) {
        const maybeErr = json as { error?: unknown };
        throw new Error(typeof maybeErr?.error === "string" ? maybeErr.error : "Falha no OCR");
      }
      const ok = json as { text?: unknown };
      const text = typeof ok.text === "string" ? ok.text : "";
      setExtractedText(text.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro no OCR");
    } finally {
      setIsBusy(false);
    }
  }

  async function generateChecklist() {
    setIsBusy(true);
    setError(null);
    setChecklist(null);
    try {
      const res = await fetch("/api/reverse-search/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tab,
          profileUrl: profileUrl.trim() || undefined,
          notes: profileNotes.trim() || undefined,
          extractedText: extractedText.trim() || undefined,
        }),
      });
      const json = (await res.json()) as unknown;
      if (!res.ok) {
        const maybeErr = json as { error?: unknown };
        throw new Error(typeof maybeErr?.error === "string" ? maybeErr.error : "Falha na checklist");
      }
      const ok = json as { steps?: unknown };
      const steps = Array.isArray(ok.steps) ? ok.steps.map((s) => String(s)).slice(0, 8) : [];
      setChecklist(steps);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao gerar checklist");
    } finally {
      setIsBusy(false);
    }
  }

  async function saveToVault(title: string, content: string) {
    setIsBusy(true);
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
        throw new Error(typeof maybeErr?.error === "string" ? maybeErr.error : "Falha ao salvar");
      }

      // refresh lightweight history
      const list = await fetch("/api/evidence", { cache: "no-store" });
      if (list.ok) {
        const data = (await list.json()) as EvidenceListResponse;
        const items = (data.items ?? []).slice(0, 5).map((it) => ({
          id: it.id,
          title: it.title,
          status: "Concluído" as const,
          when: new Date(it.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "short" }),
        }));
        setHistory(items);
      }
    } catch {
      // Offline fallback: store locally and queue for sync.
      const body = { kind: "note" as const, title, content };
      const { createLocalEvidence, queueEvidence, upsertEvidenceCache } = await import("@/lib/offline/evidence");
      const local = createLocalEvidence(body);
      upsertEvidenceCache(local);
      queueEvidence(body);
      setError("Sem internet: salvo localmente (vai sincronizar quando voltar)");
    } finally {
      setIsBusy(false);
    }
  }

  function sendToDetector(text: string) {
    try {
      sessionStorage.setItem("lince_prefill_detector_text", text);
    } catch {
      // ignore
    }
    router.push("/detector");
  }

  function statusDot(status: HistoryItem["status"]) {
    if (status === "Concluído") return "bg-emerald-500";
    if (status === "Suspeito") return "bg-amber-500";
    return "bg-rose-500";
  }

  return (
    <AppShell>
      <PageHeader
        title="Busca Reversa"
        subtitle="Imagens e Perfis"
        backHref="/dashboard"
        action={
          <button type="button" className="text-primary/60" aria-label="Ajuda">
            <span className="material-icons-round">help_outline</span>
          </button>
        }
      />

      <main className="px-6 pt-4 space-y-6">
        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">Rastreamento Manual</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Esta tela e um MVP: sem varredura automatizada. Voce pode conectar fontes autorizadas (links publicos informados manualmente).
              </p>
            </div>
            <div className="p-2 bg-primary/5 rounded-full text-primary">
              <span className="material-icons-round">search</span>
            </div>
          </div>

          <div className="mt-4 flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab("image")}
              className={`flex-1 py-2.5 text-center text-sm font-bold rounded-lg transition-all ${
                tab === "image" ? "bg-white text-primary shadow-sm" : "text-slate-600"
              }`}
            >
              Por imagem
            </button>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`flex-1 py-2.5 text-center text-sm font-bold rounded-lg transition-all ${
                tab === "profile" ? "bg-white text-primary shadow-sm" : "text-slate-600"
              }`}
            >
              Por perfil
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            {tab === "image" ? (
              <div className="text-left">
                <label className="block text-xs font-semibold text-slate-500 mb-2">Print / imagem</label>
                <label className="group block cursor-pointer">
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                  />
                  <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white p-4 transition group-hover:border-primary/30">
                    {!filePreviewUrl ? (
                      <div className="flex flex-col items-center justify-center text-center py-6">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
                          <span className="material-icons-round">add_a_photo</span>
                        </div>
                        <p className="text-sm font-bold">Selecionar imagem</p>
                        <p className="text-[11px] text-slate-500 mt-1">Recorte so a conversa para acelerar o OCR.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-primary">
                            <span className="material-icons-round">image</span>
                            <span className="text-[11px] font-bold uppercase tracking-widest">Selecionada</span>
                          </div>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.preventDefault();
                              onPickFile(null);
                            }}
                            className="text-[11px] font-bold text-slate-500 hover:text-primary transition-colors"
                          >
                            Remover
                          </button>
                        </div>
                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900 max-h-48 flex justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={filePreviewUrl} alt="Preview" className="h-full object-contain" />
                        </div>
                      </div>
                    )}
                  </div>
                </label>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={runOcr}
                    disabled={!file || isBusy}
                    className="flex-1 h-11 rounded-xl bg-primary text-white font-semibold shadow-lg shadow-primary/20 active:scale-[0.98] transition disabled:opacity-50"
                  >
                    {isBusy ? "Processando..." : "Ler (OCR)"}
                  </button>
                  <button
                    type="button"
                    onClick={generateChecklist}
                    disabled={isBusy || (!extractedText.trim() && !file)}
                    className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold active:scale-[0.98] transition disabled:opacity-50"
                  >
                    Gerar checklist
                  </button>
                </div>

                {extractedText ? (
                  <div className="mt-4">
                    <label className="block text-xs font-semibold text-slate-500 mb-2">Texto extraido</label>
                    <textarea
                      className="w-full min-h-[140px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                      value={extractedText}
                      onChange={(e) => setExtractedText(e.target.value)}
                    />
                    <div className="mt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={() => sendToDetector(extractedText)}
                        className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-primary font-bold active:scale-[0.98] transition"
                      >
                        Enviar ao Detector
                      </button>
                      <button
                        type="button"
                        onClick={() => saveToVault("Busca reversa (OCR)", extractedText)}
                        className="flex-1 h-11 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20 active:scale-[0.98] transition"
                      >
                        Salvar no Cofre
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="text-left">
                <label className="block text-xs font-semibold text-slate-500 mb-2">Link/usuario do perfil</label>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                  placeholder="Cole o link do perfil (publico) ou @usuario"
                  value={profileUrl}
                  onChange={(e) => setProfileUrl(e.target.value)}
                />
                <label className="block text-xs font-semibold text-slate-500 mb-2 mt-4">Notas (opcional)</label>
                <textarea
                  className="w-full min-h-[110px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition"
                  placeholder="O que voce quer verificar? Ex: inconsistencias, fotos reaproveitadas, historico..."
                  value={profileNotes}
                  onChange={(e) => setProfileNotes(e.target.value)}
                />
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={generateChecklist}
                    disabled={isBusy || (!profileUrl.trim() && !profileNotes.trim())}
                    className="flex-1 h-11 rounded-xl bg-primary text-white font-semibold shadow-lg shadow-primary/20 active:scale-[0.98] transition disabled:opacity-50"
                  >
                    {isBusy ? "Gerando..." : "Gerar checklist"}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveToVault("Busca reversa (perfil)", `${profileUrl}\n\n${profileNotes}`.trim())}
                    disabled={isBusy || (!profileUrl.trim() && !profileNotes.trim())}
                    className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold active:scale-[0.98] transition disabled:opacity-50"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            )}

            {checklist && checklist.length > 0 ? (
              <div className="mt-5 rounded-xl bg-white border border-slate-200 p-4 text-left">
                <p className="text-xs font-bold text-slate-700">Checklist sugerida</p>
                <div className="mt-3 space-y-2">
                  {checklist.map((s, i) => (
                    <p key={i} className="text-xs text-slate-600 flex gap-2">
                      <span className="text-slate-300">•</span>
                      {s}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </div>
            ) : null}
          </div>
        </section>

        <section className="bg-white rounded-xl p-6 shadow-xl shadow-primary/5 border border-slate-100">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary rounded-full" />
              Historico
            </h3>
            <Link href="/reverse-search/history" className="text-xs font-bold text-primary">
              Ver tudo
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {history.map((h) => (
              <div key={h.id} className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 flex-none">
                  <span className="material-icons-round">image</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{h.title}</p>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${statusDot(h.status)}`} />
                    {h.status} • {h.when}
                  </p>
                </div>
                <span className="material-icons-round text-slate-400">chevron_right</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
