"use client";

import { useCallback } from "react";
import dynamic from "next/dynamic";

import type { DiceType } from "./DiceDrawer";

interface ThreeDiceSceneProps {
  diceType: DiceType;
  results: number[];
  onSettled?: () => void;
  onClose: () => void;
}

// Lazy load DiceBox component to avoid SSR issues
const DiceBoxComponent = dynamic(() => import("./DiceBoxComponent"), {
  ssr: false,
});

export function ThreeDiceScene({
  diceType,
  results,
  onSettled,
  onClose,
}: ThreeDiceSceneProps) {
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    },
    [onClose]
  );

  return (
    <div
      className="fixed inset-0 z-[100]"
      onClick={handleBackdropClick}
    >
      {/* DiceBox needs a full-size container to render into */}
      <div className="absolute inset-0">
        <DiceBoxComponent
          diceType={diceType}
          results={results}
          onRollSettled={onSettled}
          onRollComplete={onClose}
        />
      </div>

      {/* Dice type label at top center */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 pointer-events-none z-30">
        <span className="text-white/80 text-lg font-medium uppercase tracking-wider drop-shadow-lg">
          {diceType.toUpperCase()}
        </span>
      </div>

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-white/60 hover:text-white transition-colors z-30"
      >
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Click anywhere hint */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none z-30">
        <span className="text-white/40 text-sm">
          Click anywhere or wait to close
        </span>
      </div>
    </div>
  );
}
