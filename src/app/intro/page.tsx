"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

import { useSafeMode } from "@/context/SafeModeContext";
import { useHydrated } from "@/lib/hooks/useHydrated";

function HomeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";
  const reveal = searchParams.get("reveal") === "1";
  const { disguiseEnabled } = useSafeMode();
  const hydrated = useHydrated();

  const supabase = useMemo(() => {
    try {
      return supabaseBrowser();
    } catch {
      return null;
    }
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (disguiseEnabled && !reveal) {
      // When disguise is enabled, prefer the calculator entry.
      router.replace(`/calc?next=${encodeURIComponent(next)}`);
    }
  }, [disguiseEnabled, hydrated, next, reveal, router]);

  if (hydrated && disguiseEnabled && !reveal) return null;

  async function signIn() {
    if (!supabase) {
      setMessage("Supabase não configurado no navegador (env vars).");
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setIsLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.push(next);
  }

  async function signUp() {
    if (!supabase) {
      setMessage("Supabase não configurado no navegador (env vars).");
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setIsLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("Conta criada. Se o projeto exigir confirmação, verifique seu email.");
  }

  async function signInWithGoogle() {
    if (!supabase) {
      setMessage("Supabase não configurado no navegador (env vars).");
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setIsLoading(false);
      setMessage(error.message);
    }
  }

  async function resetPassword() {
    if (!supabase) {
      setMessage("Supabase não configurado no navegador (env vars).");
      return;
    }
    if (!email.trim()) {
      setMessage("Informe seu e-mail para recuperar a senha.");
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setIsLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("Se existir uma conta com esse e-mail, enviamos um link de recuperação.");
  }

  return (
    <div
      className="relative flex h-full min-h-screen w-full flex-col overflow-x-hidden px-6 py-12 items-center justify-between text-[#2d2438]"
      style={{
        background: "linear-gradient(135deg, #fdfaff 0%, #FBCFE8 100%)",
      }}
    >
      {/* Top Section: Branding & Slogan */}
      <div className="flex flex-col items-center w-full mt-12 animate-fade-in">
        <h1
          className="text-6xl sm:text-7xl font-extralight tracking-[0.15em] mb-3 select-none"
          style={{
            background: "linear-gradient(135deg, #7c3aed 0%, #a855f7 40%, #c084fc 70%, #7c3aed 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            textShadow: "0 0 80px rgba(124,58,237,0.15)",
            fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif",
          }}
        >
          Lince
        </h1>
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent mb-4" />
        <p
          className="text-lg sm:text-xl font-light tracking-[0.2em] uppercase select-none"
          style={{
            color: "#8b6aae",
            fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif",
            letterSpacing: "0.25em",
          }}
        >
          Não é ciúmes. É instinto.
        </p>
      </div>

      {/* Main Section: Form */}
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-4">
          <div className="group relative">
            <label className="block text-sm font-medium text-primary/70 mb-1.5 ml-4">E-mail</label>
            <input
              className="w-full h-16 px-6 bg-white/70 border-0 ring-1 ring-primary/10 rounded-full text-[#130e1b] placeholder:text-[#6b4e97]/40 focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none"
              placeholder="exemplo@email.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div className="group relative">
            <label className="block text-sm font-medium text-primary/70 mb-1.5 ml-4">Senha</label>
            <div className="relative">
              <input
                className="w-full h-16 px-6 bg-white/70 border-0 ring-1 ring-primary/10 rounded-full text-[#130e1b] placeholder:text-[#6b4e97]/40 focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none"
                placeholder="••••••••"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-primary/40 hover:text-primary transition-colors"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                <span className="material-symbols-outlined">visibility</span>
              </button>
            </div>
          </div>
        </div>

        {message && (
          <div className="glass-card rounded-2xl px-4 py-3 text-sm text-[#2d2438] border border-white/60">
            {message}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-4 pt-4">
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={isLoading}
            className="w-full h-16 bg-white border border-primary/20 text-[#2d2438] font-medium rounded-full shadow-sm hover:bg-gray-50 hover:shadow-md active:scale-[0.98] transition-all text-lg flex items-center justify-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Entrar com Google
          </button>

          <div className="flex items-center gap-4 w-full my-2">
            <div className="h-px bg-primary/10 flex-1"></div>
            <span className="text-primary/30 text-xs font-medium uppercase tracking-widest">ou use seu e-mail</span>
            <div className="h-px bg-primary/10 flex-1"></div>
          </div>

          <button
            type="button"
            onClick={signIn}
            disabled={isLoading || !email.trim() || password.length < 6}
            className="w-full h-16 bg-gradient-to-r from-primary to-[#9d5cf2] text-white font-semibold rounded-full shadow-lg shadow-primary/20 hover:shadow-xl hover:opacity-95 active:scale-[0.98] transition-all text-lg disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? "Entrando..." : "Entrar"}
          </button>
          <button
            type="button"
            onClick={resetPassword}
            className="text-primary/60 text-sm font-medium hover:text-primary transition-colors text-center w-full"
          >
            Esqueci minha senha
          </button>
        </div>
      </div>

      {/* Bottom Section: Footer Actions */}
      <div className="w-full max-w-md mt-12 pb-8 flex flex-col items-center gap-6">
        <div className="flex items-center gap-4 w-full">
          <div className="h-px bg-primary/10 flex-1"></div>
          <span className="text-primary/30 text-xs font-medium uppercase tracking-widest">não tem conta?</span>
          <div className="h-px bg-primary/10 flex-1"></div>
        </div>
        <button
          type="button"
          onClick={signUp}
          disabled={isLoading || !email.trim() || password.length < 6}
          className="w-full h-14 bg-white/40 border border-primary/20 text-primary font-medium rounded-full hover:bg-white/60 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Criar Conta
        </button>

        {/* Decorative Element */}
        <div className="flex gap-2">
          <div className="w-2 h-2 rounded-full bg-soft-lavender"></div>
          <div className="w-2 h-2 rounded-full bg-millennial-pink"></div>
          <div className="w-2 h-2 rounded-full bg-primary/20"></div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense>
      <HomeInner />
    </Suspense>
  );
}
