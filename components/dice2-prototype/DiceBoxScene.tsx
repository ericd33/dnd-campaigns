"use client";

import { useEffect, useRef, useState } from "react";

interface DieResult {
  value: number;
}

interface DiceBoxInstance {
  init(): Promise<void>;
  roll(notation: string): Promise<unknown>;
  clear(): void;
}

export default function DiceBoxScene() {
  const diceBoxRef = useRef<DiceBoxInstance | null>(null);
  const isInitializedRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initDiceBox = async () => {
      try {
        // Wait for DOM element to be available
        let attempts = 0;
        while (
          !document.getElementById("dice-box-container") &&
          attempts < 50
        ) {
          await new Promise((resolve) => setTimeout(resolve, 10));
          attempts++;
        }

        if (!document.getElementById("dice-box-container")) {
          throw new Error("dice-box-container element not found after waiting");
        }

        const DiceBox = (await import("@3d-dice/dice-box")).default;

        if (isInitializedRef.current) return;

        const box = new DiceBox({
          container: "#dice-box-container",
          assetPath: "/@3d-dice/dice-box/",
          scale: 10,
          gravity: 2,
          theme: "default",
          onRollComplete: (results: DieResult[]) => {
            if (results.length > 0) {
              setResult(results[0].value);
            }
            setRolling(false);
          },
        }) as unknown as DiceBoxInstance;

        await box.init();

        diceBoxRef.current = box;
        isInitializedRef.current = true;
        setIsReady(true);
      } catch (err) {
        console.error("[DiceBox] Initialization failed:", err);
        setError(String(err));
      }
    };

    initDiceBox();

    return () => {
      if (diceBoxRef.current) {
        try {
          diceBoxRef.current.clear();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  const handleRoll = () => {
    if (!diceBoxRef.current || rolling || !isReady) return;
    setRolling(true);
    setResult(null);
    diceBoxRef.current.clear();
    diceBoxRef.current.roll("1d20");
  };

  const resultDisplay = () => {
    if (result === null) return null;

    let colorClass = "text-white";
    let label = String(result);

    if (result === 20) {
      colorClass = "text-yellow-400";
      label = "20 — Critical Hit!";
    } else if (result === 1) {
      colorClass = "text-red-500";
      label = "1 — Critical Fail!";
    }

    return (
      <div className="absolute top-12 left-1/2 -translate-x-1/2">
        <p className={`text-4xl font-bold drop-shadow-lg ${colorClass}`}>
          {label}
        </p>
      </div>
    );
  };

  return (
    <div className="relative h-full w-full">
      {/* DiceBox renders into this container */}
      <style>{`
        #dice-box-container canvas {
          width: 100% !important;
          height: 100% !important;
        }
      `}</style>
      <div
        id="dice-box-container"
        className="absolute inset-0 z-10"
        style={{ width: "100%", height: "100%" }}
      />

      {/* UI overlay */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {/* Result display */}
        {resultDisplay()}

        {/* Roll button */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={handleRoll}
            disabled={rolling || !isReady}
            className="rounded-lg bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-lg transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {rolling ? "Rolling..." : "Roll D20"}
          </button>
        </div>

        {/* Loading state */}
        {!isReady && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-white/70">Initializing dice...</p>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="pointer-events-auto absolute inset-0 flex items-center justify-center">
            <div className="rounded-lg bg-red-900 p-4 text-white">
              <p className="font-bold">DiceBox Error</p>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
