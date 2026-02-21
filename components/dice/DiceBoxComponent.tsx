"use client";

import React, { useEffect, useRef, useState } from "react";

interface DiceBoxComponentProps {
  diceType: "d20";
  results: number[];
}

export default function DiceBoxComponent({
  diceType,
  results,
}: DiceBoxComponentProps) {
  const diceBoxRef = useRef<any>(null);
  const isInitializedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize DiceBox on mount
  useEffect(() => {
    const initDiceBox = async () => {
      try {
        console.log("[DiceBox] Starting initialization...");

        // Wait for DOM element to be available
        let attempts = 0;
        const maxAttempts = 50;
        while (!document.getElementById("dice-box-container") && attempts < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 10));
          attempts++;
        }

        if (!document.getElementById("dice-box-container")) {
          throw new Error("dice-box-container element not found after waiting");
        }

        console.log("[DiceBox] DOM element found");

        // Dynamically import DiceBox to avoid SSR issues
        const DiceBox = (await import("@3d-dice/dice-box")).default;
        console.log("[DiceBox] DiceBox module imported");

        if (isInitializedRef.current) {
          console.log("[DiceBox] Already initialized, skipping");
          return;
        }

        // DiceBox v1.1.0+ API: config object as single argument
        console.log("[DiceBox] Creating DiceBox instance...");
        const box = new DiceBox({
          selector: "#dice-box-container",
          assetPath: "/@3d-dice/dice-box/",
          scale: 8,
          gravity: 2,
          theme: "default",
        });

        console.log("[DiceBox] Calling init()...");
        await box.init();
        console.log("[DiceBox] Initialization complete!");

        diceBoxRef.current = box;
        isInitializedRef.current = true;
        setIsLoading(false);
      } catch (err) {
        console.error("[DiceBox] Initialization failed:", err);
        setError(String(err));
        setIsLoading(false);
      }
    };

    initDiceBox();

    return () => {
      // Clear dice and cleanup on unmount
      if (diceBoxRef.current) {
        try {
          diceBoxRef.current.clear();
        } catch (err) {
          console.warn("Error clearing DiceBox on unmount:", err);
        }
      }
    };
  }, []);

  // Roll dice when results change
  useEffect(() => {
    // Add small delay to ensure initialization is complete
    const rollTimeout = setTimeout(() => {
      if (!isInitializedRef.current) {
        console.log("[DiceBox] Not initialized yet, skipping roll");
        return;
      }

      if (results.length === 0) {
        console.log("[DiceBox] No results to roll");
        return;
      }

      if (!diceBoxRef.current) {
        console.log("[DiceBox] DiceBox reference is null");
        return;
      }

      // Roll a d20 with the server-determined result using @notation
      const result = results[0]; // Use first result for d20
      console.log(`[DiceBox] Rolling 1d20@${result}...`);

      diceBoxRef.current
        .roll(`1d20@${result}`)
        .then(() => {
          console.log("[DiceBox] Roll completed successfully");
        })
        .catch((err: any) => {
          console.error("[DiceBox] Failed to roll dice:", err);
        });
    }, 100);

    return () => clearTimeout(rollTimeout);
  }, [results]);

  // Log roll attempts
  React.useEffect(() => {
    if (results.length > 0) {
      console.log("[DiceBox] Rolling with results:", results);
    }
  }, [results]);

  return (
    <>
      <div
        id="dice-box-container"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "transparent",
          pointerEvents: "none",
          zIndex: 50,
        }}
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-sm">Initializing dice...</div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-auto">
          <div className="bg-red-900 text-white p-4 rounded-lg">
            <p className="font-bold">DiceBox Error</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}
    </>
  );
}
