"use client";

import React, { createContext, useContext, useState } from "react";
import Cookies from "js-cookie";

interface SafeModeContextType {
    isSafeMode: boolean;
    safetyCode: string | null;
    safeModeNonce: number;
    disguiseEnabled: boolean;
    enableSafeMode: () => void;
    disableSafeMode: () => void;
    setSafetyCode: (code: string) => void;
    setDisguiseEnabled: (enabled: boolean) => void;
    biometricsEnabled: boolean;
    setBiometricsEnabled: (enabled: boolean) => void;
}

const SafeModeContext = createContext<SafeModeContextType | undefined>(undefined);

export function SafeModeProvider({ children }: { children: React.ReactNode }) {
    const [isSafeMode, setIsSafeMode] = useState(false);
    const [safeModeNonce, setSafeModeNonce] = useState(0);
    // Refresh cookie on load to match localStorage or default to TRUE
    const [disguiseEnabled, setDisguiseEnabledState] = useState<boolean>(() => {
        try {
            // Default to TRUE (enabled) unless explicitly disabled ("0")
            const stored = localStorage.getItem("lince_disguise_enabled");
            const isEnabled = stored !== "0"; // If null or "1", it's true. Only "0" is false.

            // Sync cookie initially
            if (typeof window !== "undefined") {
                Cookies.set("lince-disguise-enabled", isEnabled ? "1" : "0", { expires: 365, path: '/' });
            }
            return isEnabled;
        } catch {
            return true;
        }
    });
    const [safetyCode, setSafetyCodeState] = useState<string | null>(() => {
        try {
            return localStorage.getItem("lince_safety_code");
        } catch {
            return null;
        }
    });

    const enableSafeMode = () => {
        setSafeModeNonce((n) => n + 1);
        setIsSafeMode(true);
    };
    const disableSafeMode = () => setIsSafeMode(false);

    const setSafetyCode = (code: string) => {
        try {
            localStorage.setItem("lince_safety_code", code);
        } catch {
            // ignore
        }
        setSafetyCodeState(code);
    };

    const [biometricsEnabled, setBiometricsEnabledState] = useState<boolean>(() => {
        try {
            return localStorage.getItem("lince_biometrics_enabled") === "1";
        } catch {
            return false;
        }
    });

    const setBiometricsEnabled = (enabled: boolean) => {
        try {
            localStorage.setItem("lince_biometrics_enabled", enabled ? "1" : "0");
        } catch {
            // ignore
        }
        setBiometricsEnabledState(enabled);
    };

    const setDisguiseEnabled = (enabled: boolean) => {
        try {
            localStorage.setItem("lince_disguise_enabled", enabled ? "1" : "0");
            Cookies.set("lince-disguise-enabled", enabled ? "1" : "0", { expires: 365, path: '/' });
        } catch {
            // ignore
        }

        // Ensure each enable requires an unlock in this session.
        try {
            sessionStorage.removeItem("lince_disguise_unlocked");
            if (!enabled) {
                // If disabling, also clear the unlock cookie as it's not needed? 
                // Actually keep it or clear it? Keeping it is fine.
            }
        } catch {
            // ignore
        }
        setDisguiseEnabledState(enabled);
    };

    return (
        <SafeModeContext.Provider
            value={{
                isSafeMode,
                safetyCode,
                safeModeNonce,
                disguiseEnabled,
                biometricsEnabled,
                enableSafeMode,
                disableSafeMode,
                setSafetyCode,
                setDisguiseEnabled,
                setBiometricsEnabled,
            }}
        >
            {children}
        </SafeModeContext.Provider>
    );
}

export function useSafeMode() {
    const context = useContext(SafeModeContext);
    if (context === undefined) {
        throw new Error("useSafeMode must be used within a SafeModeProvider");
    }
    return context;
}
