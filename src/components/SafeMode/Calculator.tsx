"use client";

import { useMemo, useState } from "react";

function safeEvaluate(expr: string): number {
  // Very small parser for + - * / and % (unary percent).
  // No eval, no identifiers.
  const input = expr.replace(/\s+/g, "");
  if (!input) return 0;

  const nums: number[] = [];
  const ops: string[] = [];

  const prec: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };
  const applyOp = () => {
    const op = ops.pop();
    if (!op) return;
    const b = nums.pop();
    const a = nums.pop();
    if (a === undefined || b === undefined) throw new Error("Bad expression");
    if (op === "+") nums.push(a + b);
    else if (op === "-") nums.push(a - b);
    else if (op === "*") nums.push(a * b);
    else if (op === "/") nums.push(a / b);
  };

  let i = 0;
  let lastWasOp = true;
  while (i < input.length) {
    const ch = input[i];

    if ((ch >= "0" && ch <= "9") || ch === "." || (ch === "-" && lastWasOp)) {
      // parse number (supports unary -)
      let j = i + 1;
      while (j < input.length) {
        const c = input[j];
        if ((c >= "0" && c <= "9") || c === ".") j++;
        else break;
      }
      const raw = input.slice(i, j);
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error("Bad number");
      nums.push(n);
      i = j;
      lastWasOp = false;
      continue;
    }

    if (ch === "%") {
      // unary percent on last number
      const prev = nums.pop();
      if (prev === undefined) throw new Error("Bad percent");
      nums.push(prev / 100);
      i++;
      lastWasOp = false;
      continue;
    }

    if (ch in prec) {
      while (ops.length && prec[ops[ops.length - 1]] >= prec[ch]) {
        applyOp();
      }
      ops.push(ch);
      i++;
      lastWasOp = true;
      continue;
    }

    throw new Error("Unsupported char");
  }

  while (ops.length) applyOp();
  const out = nums.pop();
  if (out === undefined || nums.length) throw new Error("Bad expression");
  return out;
}

function CalcButton({
  label,
  color,
  wide,
  onClick,
}: {
  label: string;
  color: "light-gray" | "dark-gray" | "orange";
  wide?: boolean;
  onClick: () => void;
}) {
  const bgColors: Record<string, string> = {
    "light-gray": "bg-[#A5A5A5] text-black",
    "dark-gray": "bg-[#333333]",
    orange: "bg-[#FF9F0A]",
  };

  return (
    <button
      onClick={onClick}
      className={`${bgColors[color]} ${wide ? "col-span-2 pl-7 text-left" : "flex items-center justify-center"} h-20 text-3xl font-medium rounded-full m-2 active:brightness-125 transition-all`}
    >
      {label}
    </button>
  );
}

export default function Calculator({
  safetyCode,
  onUnlock,
}: {
  safetyCode: string | null;
  onUnlock: () => void;
}) {
  const [display, setDisplay] = useState("0");
  const [inputSequence, setInputSequence] = useState("");

  const displayLabel = useMemo(() => (display.length > 10 ? display.slice(0, 10) : display), [display]);

  function toggleSign() {
    // Toggle sign of the last number in the display.
    const s = display;
    const m = s.match(/(-?\d+(?:\.\d+)?)\s*$/);
    if (!m || m.index === undefined) return;
    const start = m.index;
    const num = m[1];
    const toggled = num.startsWith("-") ? num.slice(1) : `-${num}`;
    setDisplay(s.slice(0, start) + toggled);
  }

  const handlePress = (val: string) => {
    if (val === "C") {
      setDisplay("0");
      setInputSequence("");
      return;
    }

    if (val === "=") {
      if (safetyCode && inputSequence === safetyCode) {
        onUnlock();
        return;
      }
      try {
        const result = safeEvaluate(display);
        setDisplay(String(result));
        setInputSequence("");
      } catch {
        setDisplay("Error");
      }
      return;
    }

    setDisplay((prev) => (prev === "0" ? val : prev + val));
    setInputSequence((prev) => prev + val);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black text-white flex flex-col font-sans">
      <div className="flex-1 flex items-end justify-end p-6 pb-2">
        <span className="text-6xl font-light tracking-tight">{displayLabel}</span>
      </div>

      <div className="grid grid-cols-4 gap-[1px] bg-black pb-8">
        <CalcButton label="C" color="light-gray" onClick={() => handlePress("C")} />
        <CalcButton label="±" color="light-gray" onClick={toggleSign} />
        <CalcButton label="%" color="light-gray" onClick={() => handlePress("%")} />
        <CalcButton label="÷" color="orange" onClick={() => handlePress("/")} />

        <CalcButton label="7" color="dark-gray" onClick={() => handlePress("7")} />
        <CalcButton label="8" color="dark-gray" onClick={() => handlePress("8")} />
        <CalcButton label="9" color="dark-gray" onClick={() => handlePress("9")} />
        <CalcButton label="x" color="orange" onClick={() => handlePress("*")} />

        <CalcButton label="4" color="dark-gray" onClick={() => handlePress("4")} />
        <CalcButton label="5" color="dark-gray" onClick={() => handlePress("5")} />
        <CalcButton label="6" color="dark-gray" onClick={() => handlePress("6")} />
        <CalcButton label="-" color="orange" onClick={() => handlePress("-")} />

        <CalcButton label="1" color="dark-gray" onClick={() => handlePress("1")} />
        <CalcButton label="2" color="dark-gray" onClick={() => handlePress("2")} />
        <CalcButton label="3" color="dark-gray" onClick={() => handlePress("3")} />
        <CalcButton label="+" color="orange" onClick={() => handlePress("+")} />

        <CalcButton label="0" color="dark-gray" wide onClick={() => handlePress("0")} />
        <CalcButton label="," color="dark-gray" onClick={() => handlePress(".")} />
        <CalcButton label="=" color="orange" onClick={() => handlePress("=")} />
      </div>
    </div>
  );
}
