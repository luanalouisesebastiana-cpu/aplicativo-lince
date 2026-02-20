"use client";

import { useState, useEffect } from "react";
import { useSafeMode } from "@/context/SafeModeContext";

interface SafeModeManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SafeModeManagerModal({ isOpen, onClose }: SafeModeManagerModalProps) {
    const { safetyCode, setSafetyCode, disguiseEnabled, setDisguiseEnabled } = useSafeMode();

    // Internal state for the modal flow
    // "menu": The main options (Toggle, Change Password) - Only if code exists
    // "create": Entering a new code
    // "confirm": Confirming the new code
    const [view, setView] = useState<"menu" | "create" | "confirm">("create");

    const [code, setCode] = useState("");
    const [confirmCode, setConfirmCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    // Reset state when opening
    useEffect(() => {
        if (isOpen) {
            setError(null);
            setCode("");
            setConfirmCode("");
            // If we have a code, start at menu. Otherwise, start at create.
            if (safetyCode) {
                setView("menu");
            } else {
                setView("create");
            }
        }
    }, [isOpen, safetyCode]);

    if (!isOpen) return null;

    // --- Logic for "Menu" View ---
    const handleToggle = () => {
        setDisguiseEnabled(!disguiseEnabled);
    };

    // --- Logic for "Create/Confirm" View ---
    const handleDigit = (digit: string) => {
        if (error) setError(null);

        if (view === "create") {
            if (code.length < 4) setCode((prev) => prev + digit);
        } else if (view === "confirm") {
            if (confirmCode.length < 4) setConfirmCode((prev) => prev + digit);
        }
    };

    const handleDelete = () => {
        if (view === "create") setCode((prev) => prev.slice(0, -1));
        else if (view === "confirm") setConfirmCode((prev) => prev.slice(0, -1));
        setError(null);
    };

    const handleNextStep = () => {
        if (view === "create") {
            if (code.length < 4) {
                setError("O código deve ter 4 dígitos");
                return;
            }
            setView("confirm");
        } else if (view === "confirm") {
            if (confirmCode !== code) {
                setError("Os códigos não coincidem");
                setConfirmCode("");
                return;
            }
            // Success! Save code and enable disguise by default if not set?
            // User requirement: "Cria a senha > salva e ativa."
            setSafetyCode(code);
            setDisguiseEnabled(true);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">

                {/* --- MENU VIEW --- */}
                {view === "menu" && (
                    <div className="p-6">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                            <span className="material-icons-round text-2xl">security</span>
                        </div>
                        <h2 className="text-xl font-bold mb-6 text-center">Modo Camuflagem</h2>

                        <div className="space-y-4">
                            {/* Toggle Option */}
                            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <div className="flex flex-col">
                                    <span className="font-semibold text-sm">Status</span>
                                    <span className={`text-xs font-medium ${disguiseEnabled ? "text-green-500" : "text-slate-400"}`}>
                                        {disguiseEnabled ? "ATIVADO" : "DESATIVADO"}
                                    </span>
                                </div>
                                <button
                                    onClick={handleToggle}
                                    className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75 ${disguiseEnabled ? "bg-green-500" : "bg-slate-200"
                                        }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${disguiseEnabled ? "translate-x-6" : "translate-x-0"
                                            }`}
                                    />
                                </button>
                            </div>

                            {/* Change Password Button */}
                            <button
                                onClick={() => {
                                    setCode("");
                                    setConfirmCode("");
                                    setView("create");
                                }}
                                className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <span className="font-semibold text-sm">Alterar Senha</span>
                                <span className="material-icons-round text-slate-400">chevron_right</span>
                            </button>
                        </div>

                        <button
                            onClick={onClose}
                            className="w-full mt-6 py-3 text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
                        >
                            Fechar
                        </button>
                    </div>
                )}

                {/* --- CREATE / CONFIRM VIEW --- */}
                {(view === "create" || view === "confirm") && (
                    <div className="p-6 text-center">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                            <span className="material-icons-round text-2xl">lock</span>
                        </div>

                        <h2 className="text-xl font-bold mb-2">
                            {view === "create" ? "Criar Código" : "Confirme o Código"}
                        </h2>

                        <p className="text-sm text-slate-500 mb-6">
                            {view === "create"
                                ? "Defina um código de 4 dígitos."
                                : "Digite novamente para confirmar."}
                        </p>

                        {/* Dots */}
                        <div className="flex justify-center gap-3 mb-8">
                            {[0, 1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className={`w-3 h-3 rounded-full transition-all duration-300 ${(view === "create" ? code.length : confirmCode.length) > i
                                            ? "bg-primary scale-110"
                                            : "bg-slate-200 dark:bg-slate-700"
                                        }`}
                                />
                            ))}
                        </div>

                        {error && (
                            <p className="text-xs text-red-500 font-medium mb-4 animate-pulse">
                                {error}
                            </p>
                        )}

                        {/* Numpad */}
                        <div className="grid grid-cols-3 gap-2 mb-6">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                <button
                                    key={num}
                                    onClick={() => handleDigit(num.toString())}
                                    className="h-12 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all text-lg font-semibold"
                                >
                                    {num}
                                </button>
                            ))}
                            <button
                                onClick={() => {
                                    if (safetyCode) setView("menu"); // Back to menu if editing
                                    else onClose(); // Close if creating first time (User cancelled)
                                }}
                                className="h-12 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 active:scale-95 border border-slate-100"
                            >
                                <span className="text-xs font-bold uppercase">Voltar</span>
                            </button>
                            <button
                                onClick={() => handleDigit("0")}
                                className="h-12 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all text-lg font-semibold"
                            >
                                0
                            </button>
                            <button
                                onClick={handleDelete}
                                className="h-12 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 active:scale-95 border border-slate-100"
                            >
                                <span className="material-icons-round">backspace</span>
                            </button>
                        </div>

                        <button
                            onClick={handleNextStep}
                            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-xl transition-all active:scale-[0.98]"
                        >
                            {view === "create" ? "Continuar" : "Salvar e Ativar"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
