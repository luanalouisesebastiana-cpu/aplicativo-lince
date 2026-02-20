"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createLocalEvidence, queueEvidence, upsertEvidenceCache } from "@/lib/offline/evidence";

export default function BottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const [isBusy, setIsBusy] = useState(false);

    const navItems = [
        { name: "Início", icon: "home", href: "/dashboard" },
        { name: "Detector", icon: "psychology", href: "/detector" },
        { name: "Cofre", icon: "shield", href: "/vault" },
        { name: "Ajustes", icon: "settings", href: "/settings" },
    ];

    async function quickAdd() {
        setIsBusy(true);
        try {
            const body = {
                kind: "note" as const,
                title: "Registro rápido",
                content: "Adicionado a partir do botão +.",
            };
            const res = await fetch("/api/evidence", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(body),
            });
            if (!res.ok) throw new Error("offline");
        } catch {
            const body = {
                kind: "note" as const,
                title: "Registro rápido",
                content: "Adicionado a partir do botão +.",
            };
            const local = createLocalEvidence(body);
            upsertEvidenceCache(local);
            queueEvidence(body);
        } finally {
            setIsBusy(false);
            router.push("/vault");
        }
    }

    return (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/90 backdrop-blur-xl border-t border-slate-200 px-8 pt-4 pb-[calc(2rem+var(--safe-bottom))] flex items-center justify-between z-50">
            {navItems.slice(0, 2).map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                    <Link key={item.name} href={item.href} className="flex flex-col items-center gap-1 group">
                        <span className={`material-icons-round text-2xl ${isActive ? "text-primary" : "text-slate-600 opacity-60"}`}>
                            {item.icon}
                        </span>
                        <span className={`text-[10px] font-bold ${isActive ? "text-primary" : "text-slate-600 opacity-60"}`}>
                            {item.name}
                        </span>
                    </Link>
                );
            })}

            <div className="relative -top-10">
                <button
                    type="button"
                    onClick={quickAdd}
                    disabled={isBusy}
                    className="bg-primary shadow-lg shadow-primary/40 w-14 h-14 rounded-full flex items-center justify-center text-white ring-4 ring-background-light active:scale-95 transition-transform disabled:opacity-60"
                    aria-label="Adicionar"
                >
                    <span className="material-icons-round text-2xl">add</span>
                </button>
            </div>

            {navItems.slice(2).map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                    <Link key={item.name} href={item.href} className="flex flex-col items-center gap-1 group">
                        <span className={`material-icons-round text-2xl ${isActive ? "text-primary" : "text-slate-600 opacity-60"}`}>
                            {item.icon}
                        </span>
                        <span className={`text-[10px] font-bold ${isActive ? "text-primary" : "text-slate-600 opacity-60"}`}>
                            {item.name}
                        </span>
                    </Link>
                );
            })}
        </nav>
    );
}
