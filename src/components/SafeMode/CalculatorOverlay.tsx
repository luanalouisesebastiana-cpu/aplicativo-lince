"use client";

import { usePathname } from "next/navigation";
import Calculator from "@/components/SafeMode/Calculator";
import { useSafeMode } from "@/context/SafeModeContext";

export default function CalculatorOverlay() {
    const { isSafeMode, safetyCode, disableSafeMode, safeModeNonce } = useSafeMode();
    const pathname = usePathname();

    if (!isSafeMode) return null;
    if (pathname === "/calc") return null;

    return (
        <Calculator key={safeModeNonce} safetyCode={safetyCode} onUnlock={disableSafeMode} />
    );
}
