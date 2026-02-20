"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Calculator from "@/components/SafeMode/Calculator";
import { useSafeMode } from "@/context/SafeModeContext";

export default function CalcPage() {
  const { safetyCode } = useSafeMode();

  return (
    <Suspense fallback={<Calculator safetyCode={safetyCode} onUnlock={() => {}} />}>
      <CalcInner safetyCode={safetyCode} />
    </Suspense>
  );
}

function CalcInner({ safetyCode }: { safetyCode: string | null }) {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/dashboard";

  useEffect(() => {
    // Set a very generic title for disguise mode.
    document.title = "Calculadora";
  }, []);

  return (
    <Calculator
      safetyCode={safetyCode}
      onUnlock={() => {
        try {
          sessionStorage.setItem("lince_disguise_unlocked", "1");
        } catch {
          // ignore
        }
        router.replace(next);
      }}
    />
  );
}
