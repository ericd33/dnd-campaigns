"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

interface ThreeDiceSceneProps {
  diceType: "d20";
  results: number[];
  onClear?: () => void;
}

// Lazy load DiceBox component to avoid SSR issues
const DiceBoxComponent = dynamic(() => import("./DiceBoxComponent"), {
  ssr: false,
});

export function ThreeDiceScene({
  diceType,
  results,
  onClear,
}: ThreeDiceSceneProps) {
  return (
    <div className="absolute inset-0 pointer-events-auto z-50">
      <DiceBoxComponent diceType={diceType} results={results} />

      {onClear && (
        <button
          onClick={onClear}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-800/90 hover:bg-slate-700 text-white px-6 py-2 rounded-lg font-medium text-sm transition-colors shadow-lg border border-slate-600"
        >
          Clear Dice
        </button>
      )}
    </div>
  );
}
