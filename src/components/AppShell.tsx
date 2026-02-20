"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { useSafeMode } from "@/context/SafeModeContext";

type AppShellProps = {
  children: ReactNode;
  showNav?: boolean;
  frame?: boolean;
  className?: string;
};

export default function AppShell({
  children,
  showNav = true,
  frame = true,
  className = "",
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { disguiseEnabled } = useSafeMode();

  useEffect(() => {
    if (!disguiseEnabled) return;
    if (pathname === "/calc") return;
    if (pathname === "/auth/callback") return;

    let unlocked = false;
    try {
      unlocked = sessionStorage.getItem("lince_disguise_unlocked") === "1";
    } catch {
      unlocked = false;
    }
    if (unlocked) return;

    const next = encodeURIComponent(pathname || "/dashboard");
    router.replace(`/calc?next=${next}`);
  }, [disguiseEnabled, pathname, router]);

  return (
    <div className={`min-h-screen bg-background-light font-display text-foreground ${className}`.trim()}>
      <div
        className={`relative mx-auto w-full max-w-md min-h-screen bg-background-light ${
          frame ? "border-x border-primary/5" : ""
        }`.trim()}
      >
        <div className={showNav ? "pb-28" : ""}>{children}</div>
        {showNav ? <BottomNav /> : null}
      </div>
    </div>
  );
}
