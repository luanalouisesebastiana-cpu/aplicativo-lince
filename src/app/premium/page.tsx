"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PageHeader from "@/components/PageHeader";
import { supabaseBrowser } from "@/lib/supabase/browser";

type Subscription = {
    plan: string;
    status: string;
    expires_at: string;
} | null;

const PLANS = [
    {
        id: "mensal",
        name: "Mensal",
        price: "R$ 29,99",
        priceNum: 29.99,
        period: "/mês",
        totalLabel: null as string | null,
        badge: null as string | null,
        features: [
            "Análises ilimitadas",
            "Detector de gaslighting",
            "Verificador de álibis",
            "Busca reversa de imagens",
            "Cofre de evidências",
        ],
        // Replace with your actual Kiwify checkout link for the monthly plan
        checkoutUrl: "",
    },
    {
        id: "anual",
        name: "Anual",
        price: "12x R$ 12,25",
        priceNum: 147,
        period: "/mês",
        totalLabel: "ou R$ 147,00 à vista",
        badge: "Economia de 59%",
        features: [
            "Tudo do plano mensal",
            "Análises ilimitadas",
            "Suporte prioritário",
            "Relatórios avançados",
            "Acesso antecipado a novidades",
        ],
        // Replace with your actual Kiwify checkout link for the annual plan
        checkoutUrl: "",
    },
];

function PremiumPageInner() {
    const searchParams = useSearchParams();
    const justPaid = searchParams.get("status") === "success";

    const supabase = useMemo(() => {
        try {
            return supabaseBrowser();
        } catch {
            return null;
        }
    }, []);

    const [subscription, setSubscription] = useState<Subscription>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        (async () => {
            if (!supabase) {
                setLoading(false);
                return;
            }

            const { data: userData } = await supabase.auth.getUser();
            if (!alive) return;

            const email = userData.user?.email;
            if (email) {
                const { data } = await supabase
                    .from("subscriptions")
                    .select("plan, status, expires_at")
                    .eq("email", email.toLowerCase())
                    .eq("status", "active")
                    .single();

                if (!alive) return;

                if (data && new Date(data.expires_at) > new Date()) {
                    setSubscription(data);
                }
            }
            setLoading(false);
        })();
        return () => { alive = false; };
    }, [supabase]);

    const isPremium = subscription !== null;

    function handleSubscribe(plan: typeof PLANS[number]) {
        if (!plan.checkoutUrl) {
            alert("Link de checkout ainda não configurado. Configure no painel da Kiwify e atualize o código.");
            return;
        }
        window.open(plan.checkoutUrl, "_blank");
    }

    return (
        <AppShell>
            <PageHeader
                title="Premium"
                subtitle="Lince"
                backHref="/dashboard"
            />

            <main className="px-6 pt-4 pb-32 space-y-6">
                {/* Success Banner */}
                {justPaid && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 animate-fade-in">
                        <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-none">
                            <span className="material-icons-round text-emerald-600">check_circle</span>
                        </div>
                        <div>
                            <p className="font-semibold text-emerald-800 text-sm">Pagamento confirmado!</p>
                            <p className="text-xs text-emerald-600">Seu acesso premium será ativado em instantes.</p>
                        </div>
                    </div>
                )}

                {/* Active Subscription Badge */}
                {isPremium && (
                    <div className="bg-gradient-to-r from-primary/10 to-purple-100 border border-primary/20 rounded-xl p-4 flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center flex-none">
                            <span className="material-icons-round text-primary">workspace_premium</span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm">Premium Ativo</p>
                            <p className="text-xs text-slate-500">
                                Plano {subscription!.plan} • Expira em{" "}
                                {new Date(subscription!.expires_at).toLocaleDateString("pt-BR")}
                            </p>
                        </div>
                        <span className="material-icons-round text-primary">verified</span>
                    </div>
                )}

                {/* Hero Section */}
                {!isPremium && (
                    <div className="text-center py-4">
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary via-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/30">
                            <span className="material-icons-round text-white text-3xl">diamond</span>
                        </div>
                        <h2 className="text-xl font-bold mb-2">Desbloqueie todo o potencial</h2>
                        <p className="text-sm text-slate-500 max-w-xs mx-auto">
                            Acesse ferramentas avançadas de análise e proteja suas evidências com segurança total.
                        </p>
                    </div>
                )}

                {/* Plan Cards */}
                <div className="space-y-4">
                    {PLANS.map((plan) => (
                        <div
                            key={plan.id}
                            className={`relative bg-white rounded-2xl border overflow-hidden transition-all ${plan.id === "anual"
                                ? "border-primary shadow-lg shadow-primary/10 ring-2 ring-primary/20"
                                : "border-slate-200 shadow-sm"
                                }`}
                        >
                            {/* Badge */}
                            {plan.badge && (
                                <div className="absolute top-0 right-0 bg-gradient-to-l from-primary to-purple-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wide">
                                    {plan.badge}
                                </div>
                            )}

                            <div className="p-5">
                                {/* Plan Name + Price */}
                                <div className="flex items-baseline gap-2 mb-1">
                                    <h3 className="text-lg font-bold">{plan.name}</h3>
                                    <div className="flex items-baseline gap-1 ml-auto">
                                        <span className="text-2xl font-extrabold text-primary">
                                            {plan.price}
                                        </span>
                                        <span className="text-xs text-slate-400">{plan.period}</span>
                                    </div>
                                </div>
                                {plan.totalLabel && (
                                    <p className="text-[11px] text-slate-400 text-right mb-3">{plan.totalLabel}</p>
                                )}
                                {!plan.totalLabel && <div className="mb-3" />}

                                {/* Features */}
                                <ul className="space-y-2 mb-5">
                                    {plan.features.map((f) => (
                                        <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                                            <span className="material-icons-round text-primary text-base">check_circle</span>
                                            {f}
                                        </li>
                                    ))}
                                </ul>

                                {/* CTA Button */}
                                <button
                                    type="button"
                                    onClick={() => handleSubscribe(plan)}
                                    disabled={isPremium || loading}
                                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${plan.id === "anual"
                                        ? "bg-gradient-to-r from-primary to-purple-600 text-white shadow-md shadow-primary/30 hover:shadow-lg"
                                        : "bg-primary/10 text-primary hover:bg-primary/20"
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {isPremium
                                        ? "Plano Ativo"
                                        : loading
                                            ? "Carregando..."
                                            : `Assinar ${plan.name}`}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* FAQ / Info */}
                <section className="space-y-3 pt-2">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                        Perguntas Frequentes
                    </h3>

                    <div className="bg-white rounded-xl border border-slate-100 divide-y divide-slate-100">
                        <details className="group">
                            <summary className="p-4 text-sm font-medium cursor-pointer flex items-center justify-between">
                                Como funciona o pagamento?
                                <span className="material-icons-round text-slate-400 text-sm group-open:rotate-180 transition-transform">expand_more</span>
                            </summary>
                            <p className="px-4 pb-4 text-xs text-slate-500">
                                O pagamento é processado de forma segura pela Kiwify via PIX ou cartão de crédito.
                                Após a confirmação, seu acesso premium é ativado automaticamente.
                            </p>
                        </details>
                        <details className="group">
                            <summary className="p-4 text-sm font-medium cursor-pointer flex items-center justify-between">
                                Posso cancelar a qualquer momento?
                                <span className="material-icons-round text-slate-400 text-sm group-open:rotate-180 transition-transform">expand_more</span>
                            </summary>
                            <p className="px-4 pb-4 text-xs text-slate-500">
                                Sim! Você pode cancelar quando quiser. O acesso premium continua até o fim do período pago.
                            </p>
                        </details>
                        <details className="group">
                            <summary className="p-4 text-sm font-medium cursor-pointer flex items-center justify-between">
                                Meus dados estão seguros?
                                <span className="material-icons-round text-slate-400 text-sm group-open:rotate-180 transition-transform">expand_more</span>
                            </summary>
                            <p className="px-4 pb-4 text-xs text-slate-500">
                                Absolutamente. O Lince usa criptografia de ponta-a-ponta e seus dados nunca saem do dispositivo sem sua autorização.
                            </p>
                        </details>
                    </div>
                </section>

                {/* Trust Section */}
                <div className="text-center pt-2 space-y-2">
                    <div className="flex items-center justify-center gap-2 text-slate-400">
                        <span className="material-icons-round text-sm">lock</span>
                        <span className="text-[10px] font-medium uppercase tracking-wider">Pagamento seguro via Kiwify</span>
                    </div>
                    <p className="text-[10px] text-slate-300">
                        Ao assinar, você concorda com nossos Termos de Uso e Política de Privacidade.
                    </p>
                </div>
            </main>
        </AppShell>
    );
}

export default function PremiumPage() {
    return (
        <Suspense>
            <PremiumPageInner />
        </Suspense>
    );
}
