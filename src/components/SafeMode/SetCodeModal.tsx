"use client";

import { useState } from "react";
import { useSafeMode } from "@/context/SafeModeContext";

interface SetCodeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function SetCodeModal({ isOpen, onClose, onSuccess }: SetCodeModalProps) {
    const { setSafetyCode } = useSafeMode();
    const [code, setCode] = useState("");
    const [confirmCode, setConfirmCode] = useState("");
    const [step, setStep] = useState<"create" | "confirm">("create");
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleDigit = (digit: string) => {
        if (error) setError(null);
        
        if (step === "create") {
            if (code.length < 4) setCode((prev) => prev + digit);
        } else {
            if (confirmCode.length < 4) setConfirmCode((prev) => prev + digit);
        }
    };

    const handleDelete = () => {
        if (step === "create") setCode((prev) => prev.slice(0, -1));
        else setConfirmCode((prev) => prev.slice(0, -1));
        setError(null);
    };

    const handleConfirm = () => {
        if (step === "create") {
            if (code.length < 4) {
                setError("O código deve ter 4 dígitos");
                return;
            }
            setStep("confirm");
        } else {
            if (confirmCode !== code) {
                setError("Os códigos não coincidem");
                setConfirmCode("");
                return;
            }
            setSafetyCode(code);
            onSuccess();
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-6 text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                        <span className="material-icons-round text-2xl">lock</span>
                    </div>
                    
                    <h2 className="text-xl font-bold mb-2">
                        {step === "create" ? "Criar Código de Segurança" : "Confirme o Código"}
                    </h2>
                    
                    <p className="text-sm text-slate-500 mb-6">
                        {step === "create" 
                            ? "Defina um código de 4 dígitos para sair do Modo Seguro." 
                            : "Digite o código novamente para confirmar."}
                    </p>

                    {/* Display Code */}
                    <div className="flex justify-center gap-3 mb-8">
                        {[0, 1, 2, 3].map((i) => (
                            <div 
                                key={i} 
                                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                                    (step === "create" ? code.length : confirmCode.length) > i 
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
                             onClick={onClose}
                             className="h-12 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 active:scale-95"
                        >
                            <span className="text-xs font-bold uppercase">Cancelar</span>
                        </button>
                        <button
                            onClick={() => handleDigit("0")}
                            className="h-12 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all text-lg font-semibold"
                        >
                            0
                        </button>
                        <button
                            onClick={handleDelete}
                            className="h-12 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 active:scale-95"
                        >
                            <span className="material-icons-round">backspace</span>
                        </button>
                    </div>

                    <button
                        onClick={handleConfirm}
                        className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-xl transition-all active:scale-[0.98]"
                    >
                        {step === "create" ? "Continuar" : "Confirmar e Ativar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
