export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-background-light text-foreground font-display">
      <div className="mx-auto w-full max-w-md min-h-screen px-6 pt-16 pb-10">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xl shadow-primary/5 p-6">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <span className="material-icons-round text-slate-500">wifi_off</span>
          </div>
          <h1 className="text-lg font-bold tracking-tight">Voce esta offline</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Algumas funcoes do Lince dependem de internet (login, sincronizacao e analises). Mesmo assim, voce ainda pode navegar
            pelas telas que ja foram carregadas e ver conteudos em cache.
          </p>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Dica: quando voltar a ter sinal, o app tenta sincronizar automaticamente o que ficou pendente.
          </div>
        </div>
      </div>
    </div>
  );
}
