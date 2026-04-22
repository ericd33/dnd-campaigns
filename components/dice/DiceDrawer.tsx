"use client";

import { useState } from "react";
import { Id } from "../../convex/_generated/dataModel";

export type DiceType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";

interface DiceDrawerProps {
  campaignId: Id<"campaigns">;
  onRoll: (diceType: DiceType, count: number) => Promise<void>;
}

const DICE: { type: DiceType; label: string; color: string }[] = [
  { type: "d4", label: "D4", color: "text-emerald-300" },
  { type: "d6", label: "D6", color: "text-sky-400" },
  { type: "d8", label: "D8", color: "text-violet-300" },
  { type: "d20", label: "D20", color: "text-pink-300" },
];

function DiceIcon({ type, className }: { type: DiceType; className: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
      {type === "d4" && <polygon points="50,10 90,85 10,85" />}
      {type === "d6" && <rect x="15" y="15" width="70" height="70" rx="4" />}
      {type === "d8" && (
        <>
          <polygon points="50,8 90,50 50,92 10,50" />
          <line x1="10" y1="50" x2="90" y2="50" strokeWidth="2" />
        </>
      )}
      {type === "d20" && (
        <>
          <polygon points="50,5 95,30 95,70 50,95 5,70 5,30" />
          <line x1="50" y1="5" x2="50" y2="95" strokeWidth="2" />
          <line x1="5" y1="30" x2="95" y2="70" strokeWidth="2" />
          <line x1="95" y1="30" x2="5" y2="70" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

export function DiceDrawer({ campaignId: _campaignId, onRoll }: DiceDrawerProps) {
  const [rollingType, setRollingType] = useState<DiceType | null>(null);
  const [count, setCount] = useState(1);

  const clampedCount = Math.max(1, Math.min(100, Math.floor(count) || 1));

  const handleDiceClick = async (diceType: DiceType) => {
    if (rollingType) return;
    setRollingType(diceType);
    try {
      await onRoll(diceType, clampedCount);
    } catch (error) {
      console.error("Failed to roll:", error);
    } finally {
      setRollingType(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm text-slate-400 font-medium uppercase tracking-wide">
          Roll Dice
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-400">
          <span>Count</span>
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            onBlur={() => setCount(clampedCount)}
            className="w-14 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-center text-white text-sm focus:outline-none focus:border-amber-500"
          />
        </label>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {DICE.map(({ type, label, color }) => (
          <button
            key={type}
            onClick={() => handleDiceClick(type)}
            disabled={rollingType !== null}
            className="relative flex flex-col items-center justify-center p-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 rounded-lg transition-all"
          >
            <DiceIcon type={type} className={`w-7 h-7 ${color}`} />
            <div className="text-[11px] font-bold text-white mt-1">{label}</div>

            {rollingType === type && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-500 text-center">
        Click a die to roll — everyone will see it
      </div>
    </div>
  );
}
