"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
import AppShell from "@/components/AppShell";
import { useHydrated } from "@/lib/hooks/useHydrated";
import PageHeader from "@/components/PageHeader";
import { useSafeMode } from "@/context/SafeModeContext";
import SafeModeManagerModal from "@/components/SafeMode/SafeModeManagerModal";
import Toggle from "@/components/Toggle";
import { useBiometrics } from "@/lib/hooks/useBiometrics";

export default function Settings() {
  const router = useRouter();
  const { disguiseEnabled, biometricsEnabled, setBiometricsEnabled } = useSafeMode();
  const { isAvailable: isBiometricsAvailable, authenticate } = useBiometrics();
  const hydrated = useHydrated();
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [notifications, setNotifications] = useState({
    push: true,
  });


  const signOut = async () => {
    const supabase = supabaseBrowser();
    await supabase.auth.signOut();
    router.refresh();
    router.push("/login");
  };


  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    fetchUser();
  }, []);

  return (
    <AppShell>
      <SafeModeManagerModal
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
      />

      <PageHeader title="Ajustes" backHref="/dashboard" />

      <main className="px-6 pb-24 space-y-6">
        {/* Section: Perfil */}
        <section className="mt-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 text-2xl font-bold">
              {user?.email?.[0]?.toUpperCase() || <span className="material-icons-round">person</span>}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {user?.user_metadata?.full_name || "Usuário Lince"}
              </h2>
              <p className="text-sm text-slate-500">{user?.email || "Carregando..."}</p>
            </div>
          </div>
        </section>

        {/* Section: Notificações */}
        <section>
          <h2 className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Notificações</h2>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 divide-y divide-slate-100">
            <div className="flex flex-col p-4 gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-red-500">
                    <span className="material-icons-round text-sm">notifications</span>
                  </div>
                  <div>
                    <p className="font-medium">Notificações Push</p>
                    <p className="text-[10px] text-slate-400">Alertas discretos de sistema</p>
                  </div>
                </div>
                <Toggle
                  checked={notifications.push}
                  onChange={async (v) => {
                    setNotifications((prev) => ({ ...prev, push: v }));
                    if (v && "Notification" in window) {
                      const permission = await Notification.requestPermission();
                      if (permission !== "granted") {
                        setNotifications((prev) => ({ ...prev, push: false }));
                        setMessage("Permissão de notificação negada.");
                        setTimeout(() => setMessage(""), 3000);
                      }
                    }
                  }}
                />
              </div>

              {notifications.push && (
                <button
                  type="button"
                  onClick={() => {
                    if ("Notification" in window && Notification.permission === "granted") {
                      try {
                        // Tenta usar Service Worker se disponível (para Android/Mobile)
                        navigator.serviceWorker.ready.then(registration => {
                          registration.showNotification("System Update", {
                            body: "Sincronização de dados concluída com sucesso.",
                            icon: "/icon-192x192.png",
                            badge: "/icon-192x192.png",
                            vibrate: [200, 100, 200]
                          } as any);
                        }).catch(() => {
                          // Fallback para notificação simples
                          new Notification("System Update", {
                            body: "Sincronização de dados concluída com sucesso.",
                            icon: "/icon-192x192.png"
                          });
                        });
                      } catch (e) {
                        new Notification("System Update", {
                          body: "Sincronização de dados concluída com sucesso.",
                          icon: "/icon-192x192.png"
                        });
                      }
                    } else {
                      setMessage("Habilite as notificações primeiro.");
                      setTimeout(() => setMessage(""), 3000);
                    }
                  }}
                  className="w-full py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-icons-round text-sm">science</span>
                  Testar Notificação Discreta
                </button>
              )}
            </div>

          </div>
        </section>

        {/* Section: Segurança */}
        <section>
          <h2 className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Segurança</h2>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 divide-y divide-slate-100">

            <button
              type="button"
              onClick={() => setIsManagerOpen(true)}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <span className="material-icons-round text-sm">theater_comedy</span>
                </div>
                <div>
                  <p className="font-medium">Modo Camuflagem</p>
                  <p className="text-[11px] text-slate-400">Calculadora, senha e disfarce</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm ${hydrated && disguiseEnabled ? "text-green-500 font-medium" : "text-slate-400"}`}>
                  {hydrated && disguiseEnabled ? "Ativado" : "Desativado"}
                </span>
                <span className="material-icons-round text-slate-400">chevron_right</span>
              </div>
            </button>

            {isBiometricsAvailable && (
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <span className="material-icons-round text-sm">fingerprint</span>
                  </div>
                  <div>
                    <p className="font-medium">Biometria (FaceID)</p>
                    <p className="text-[10px] text-slate-400">Proteção extra ao abrir o app</p>
                  </div>
                </div>
                <Toggle
                  checked={hydrated && biometricsEnabled}
                  onChange={async (v) => {
                    if (v) {
                      // Enabling: Require biometric proof
                      const success = await authenticate();
                      if (success) {
                        setBiometricsEnabled(true);
                        setMessage("Biometria ativada com sucesso.");
                        setTimeout(() => setMessage(""), 3000);
                      } else {
                        setMessage("Falha na autenticação biométrica.");
                        setTimeout(() => setMessage(""), 3000);
                      }
                    } else {
                      // Disabling: Just disable (or require auth? for now simple toggle)
                      setBiometricsEnabled(false);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </section>

        {/* Section: Assinatura */}
        <section>
          <h2 className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Assinatura</h2>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100">
            <a
              href="/premium"
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-purple-200 flex items-center justify-center text-primary">
                  <span className="material-icons-round text-sm">workspace_premium</span>
                </div>
                <div>
                  <p className="font-medium">Lince Premium</p>
                  <p className="text-[11px] text-slate-400">Desbloqueie todas as funcionalidades</p>
                </div>
              </div>
              <span className="material-icons-round text-slate-400">chevron_right</span>
            </a>
          </div>
        </section>

        {/* Section: Conta */}
        <section>
          <h2 className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Conta</h2>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100">
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <span className="font-medium">Sair da Conta</span>
              <span className="material-icons-round text-slate-400">logout</span>
            </button>
          </div>
          {message && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {message}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="text-center space-y-4 pt-2 pb-8">
          <p className="text-xs text-slate-400 px-8">
            Lince utiliza criptografia de ponta-a-ponta. Seus dados nunca saem do seu dispositivo sem sua autorização.
          </p>
          <div className="flex justify-center gap-6">
            <button type="button" className="text-xs text-primary font-medium">Termos</button>
            <div className="w-1 h-1 bg-slate-300 rounded-full mt-1.5"></div>
            <button type="button" className="text-xs text-primary font-medium">Privacidade</button>
            <div className="w-1 h-1 bg-slate-300 rounded-full mt-1.5"></div>
            <button type="button" className="text-xs text-primary font-medium">Ajuda</button>
          </div>
          <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">Versão 2.4.0 (Safe Build)</p>
        </footer>
      </main>

      {/* TEMP DEBUG */}
      <div className="fixed bottom-0 left-0 w-full bg-black/80 text-white text-[10px] p-2 z-50 pointer-events-none">
        DEBUG: Biometrics {isBiometricsAvailable ? "AVAILABLE" : "UNAVAILABLE"} |
        Secure: {typeof window !== "undefined" && window.isSecureContext ? "YES" : "NO"} |
        PKey: {typeof window !== "undefined" && window.PublicKeyCredential ? "YES" : "NO"}
      </div>
    </AppShell>
  );

}
