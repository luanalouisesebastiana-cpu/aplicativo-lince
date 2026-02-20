"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useSafeMode } from "@/context/SafeModeContext";

export default function CalculatorPage() {
  const router = useRouter();
  const { setDisguiseEnabled, safetyCode } = useSafeMode();
  const [display, setDisplay] = useState("0");
  const [prevValue, setPrevValue] = useState<string | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [history, setHistory] = useState<string>("");

  // SECRET CODE: Dynamic from Context (Default 7391)
  const SECRET_CODE = (safetyCode || "7391") + "=";

  // BACKUP CODE: 0000= (Reset/Help)
  const BACKUP_CODE = "0000=";
  // PANIC CODE: 999=
  const PANIC_CODE = "999=";

  const unlockApp = () => {
    const screen = document.getElementById("calc-screen");
    if (screen) {
      screen.style.color = "#a855f7";
      screen.innerText = "UNLOCKED";
    }

    setTimeout(() => {
      setDisguiseEnabled(false);
      localStorage.setItem("lince-unlocked", "true");
      Cookies.set("lince-unlocked", "true", { expires: 1, path: '/' });
      router.push("/intro");
    }, 800);
  };

  const panicMode = () => {
    clearDisplay();
    setHistory("");
    alert("Erro de Sistema: Memória Insuficiente.");
    window.location.href = "https://google.com";
  };

  const showBackupHint = () => {
    unlockApp();
  };

  const inputDigit = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? digit : display + digit);
    }
  };

  const inputDot = () => {
    if (!display.includes(".")) {
      setDisplay(display + ".");
      setWaitingForOperand(false);
    }
  };

  const clearDisplay = () => {
    setDisplay("0");
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const performOperation = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (prevValue === null) {
      setPrevValue(String(inputValue));
    } else if (operator) {
      const currentValue = prevValue || "0";
      const newValue = calculate(parseFloat(currentValue), inputValue, operator);

      setPrevValue(String(newValue));
      setDisplay(String(newValue));
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  };

  const calculate = (prev: number, next: number, op: string) => {
    switch (op) {
      case "+": return prev + next;
      case "-": return prev - next;
      case "×":
      case "*": return prev * next;
      case "÷":
      case "/": return prev / next;
      case "=": return next;
      default: return next;
    }
  };

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // ... previous code ...

  const handleInput = (char: string) => {
    const newHistory = (history + char).slice(-10);
    setHistory(newHistory);

    // Check for SECRET CODE
    if (newHistory.endsWith(SECRET_CODE)) {
      unlockApp();
      setFailedAttempts(0); // Reset on success
      return;
    }

    // Check for BACKUP CODE used as input
    if (newHistory.endsWith(BACKUP_CODE)) {
      showBackupHint();
      setFailedAttempts(0);
      return;
    }

    // Check for PANIC CODE
    if (newHistory.endsWith(PANIC_CODE)) {
      panicMode();
      return;
    }

    if (/\d/.test(char)) {
      inputDigit(char);
    } else if (char === ".") {
      inputDot();
    } else if (char === "C") {
      clearDisplay();
      // Only reset failed attempts if explicit clear? No, keep counting failures on "="
    } else if (char === "=") {
      performOperation("=");
      // Logic: If "=" is pressed and code wasn't correct (above check failed), it's a failed attempt?
      // "Calculadora: usuario digita a senha secreta... se erra a senha..."
      // Usually users type code then "=" for unlock.
      // If we are here, unlock failed.
      const isMathOperation = operator !== null;
      // If it looks like a code entry (just numbers then =), count as failure.
      // But user might be calculating 5+5=10.
      // Let's assume failure if the result is NOT 7391 (or secret code) AND no operator was used? 
      // Or just count every "=" press that doesn't unlock?
      // The user says "TENTA DIGITAR E ERRA A SENHA".
      // Let's increment failure if display matches length of a code (4 digits) and isn't the code.
      // Or simpler: increment on every "=" that doesn't unlock.
      setFailedAttempts(prev => {
        const newCount = prev + 1;
        if (newCount >= 6) {
          setShowForgotModal(true);
          return 0; // Reset after showing modal
        }
        return newCount;
      });
    } else {
      performOperation(char);
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-black text-white overflow-hidden items-center justify-center bg-neutral-950 relative">

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center">
            <h3 className="text-xl font-bold text-white mb-2">Esqueceu a senha?</h3>
            <p className="text-neutral-400 text-sm mb-6">
              Deseja recuperar o acesso ao seu Lince?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowForgotModal(false)}
                className="flex-1 py-3 rounded-xl bg-neutral-800 text-neutral-300 font-medium hover:bg-neutral-700 transition"
              >
                Não
              </button>
              <button
                onClick={() => {
                  setShowForgotModal(false);
                  alert("Digite 0000 e aperte igual (=) para entrar e redefinir sua senha.");
                }}
                className="flex-1 py-3 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-500 transition"
              >
                Sim
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full h-full max-w-md bg-black flex flex-col shadow-2xl overflow-hidden relative">

        {/* Display Area: Expands to fill available space */}
        <div className="flex-1 flex flex-col justify-end p-6 pb-4">
          <span
            id="calc-screen"
            className="text-7xl font-light tracking-tight text-right w-full overflow-hidden break-all leading-tight text-white transition-colors duration-300"
          >
            {display}
          </span>
        </div>

        {/* Keypad: Grid that fills the bottom portion */}
        <div className="grid grid-cols-4 gap-3 p-4 pb-12 bg-black w-full">
          {/* Row 1 */}
          <CalcButton label="AC" onClick={() => handleInput("C")} color="text-black bg-neutral-300 hover:bg-neutral-200" />
          <CalcButton label="+/-" onClick={() => { }} color="text-black bg-neutral-300 hover:bg-neutral-200" />
          <CalcButton label="%" onClick={() => { }} color="text-black bg-neutral-300 hover:bg-neutral-200" />
          <CalcButton label="÷" onClick={() => handleInput("÷")} color="text-white bg-amber-500 hover:bg-amber-400" />

          {/* Row 2 */}
          <CalcButton label="7" onClick={() => handleInput("7")} />
          <CalcButton label="8" onClick={() => handleInput("8")} />
          <CalcButton label="9" onClick={() => handleInput("9")} />
          <CalcButton label="×" onClick={() => handleInput("×")} color="text-white bg-amber-500 hover:bg-amber-400" />

          {/* Row 3 */}
          <CalcButton label="4" onClick={() => handleInput("4")} />
          <CalcButton label="5" onClick={() => handleInput("5")} />
          <CalcButton label="6" onClick={() => handleInput("6")} />
          <CalcButton label="-" onClick={() => handleInput("-")} color="text-white bg-amber-500 hover:bg-amber-400" />

          {/* Row 4 */}
          <CalcButton label="1" onClick={() => handleInput("1")} />
          <CalcButton label="2" onClick={() => handleInput("2")} />
          <CalcButton label="3" onClick={() => handleInput("3")} />
          <CalcButton label="+" onClick={() => handleInput("+")} color="text-white bg-amber-500 hover:bg-amber-400" />

          {/* Row 5 */}
          <CalcButton label="0" onClick={() => handleInput("0")} wide />
          <CalcButton label="." onClick={() => handleInput(".")} />
          <CalcButton label="=" onClick={() => handleInput("=")} color="text-white bg-amber-500 hover:bg-amber-400" />
        </div>
      </div>
    </div>
  );
}

function CalcButton({ label, onClick, color, wide }: { label: string, onClick: () => void, color?: string, wide?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`
        text-3xl m-0 transition-all active:opacity-75 flex items-center justify-center font-medium
        ${color || "bg-neutral-800 text-white hover:bg-neutral-700"}
        ${wide ? "col-span-2 w-full rounded-full pl-8 justify-start aspect-[2/1]" : "rounded-full aspect-square"}
      `}
    >
      {label}
    </button>
  );
}
