import Link from "next/link";
import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
};

export default function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = "Voltar",
  action,
}: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-primary/5 bg-background-light/80 backdrop-blur-md">
      <div className="px-6 pt-[calc(2.75rem+var(--safe-top))] pb-4">
        <div className="flex items-center justify-between gap-3">
          {backHref ? (
            <Link
              href={backHref}
              className="h-10 w-10 flex-none rounded-full border border-primary/10 bg-white/60 flex items-center justify-center text-primary/70 active:scale-95 transition-transform"
              aria-label={backLabel}
            >
              <span className="material-icons-round">chevron_left</span>
            </Link>
          ) : (
            <div className="h-10 w-10" />
          )}

          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-lg font-semibold tracking-tight truncate text-[#130e1b]">{title}</h1>
            {subtitle ? (
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary/60 truncate mt-1">
                {subtitle}
              </p>
            ) : null}
          </div>

          <div className="h-10 w-10 flex-none flex items-center justify-center">{action ?? null}</div>
        </div>
      </div>
    </header>
  );
}
