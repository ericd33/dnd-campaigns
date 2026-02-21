"use client";

import { useState } from "react";
import { Id } from "../../convex/_generated/dataModel";

interface DiceDrawerProps {
  campaignId: Id<"campaigns">;
  onRoll: () => Promise<void>;
}

export function DiceDrawer({ campaignId, onRoll }: DiceDrawerProps) {
  const [isRolling, setIsRolling] = useState(false);

  const handleDiceClick = async () => {
    setIsRolling(true);
    try {
      await onRoll();
    } catch (error) {
      console.error("Failed to roll:", error);
    } finally {
      setIsRolling(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="text-sm text-slate-400 font-medium uppercase tracking-wide">
        Roll D20
      </div>

      {/* D20 Button */}
      <button
        onClick={handleDiceClick}
        disabled={isRolling}
        className="relative flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-600 disabled:opacity-50 rounded-lg transition-all"
      >
        {/* D20 Icon */}
        <svg className="w-12 h-12 text-pink-300" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="50" cy="50" r="35" />
          <path d="M 50 15 L 85 50 L 50 85 L 15 50 Z" />
          <line x1="50" y1="15" x2="50" y2="85" />
          <line x1="15" y1="50" x2="85" y2="50" />
        </svg>

        {/* Label */}
        <div className="text-lg font-bold text-white mt-3">D20</div>

        {/* Spinner overlay */}
        {isRolling && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-lg">
            <div className="animate-spin">
              <svg
                className="w-8 h-8 text-amber-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        )}
      </button>

      {/* Info text */}
      <div className="text-xs text-slate-500 text-center">
        Click to roll and see the result on the map
      </div>
    </div>
  );
}
