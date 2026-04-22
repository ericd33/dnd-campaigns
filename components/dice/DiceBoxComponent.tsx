"use client";

import { useEffect, useRef, useState } from "react";

type DiceType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";

interface DiceBoxComponentProps {
  diceType: DiceType;
  results: number[];
  onRollSettled?: () => void;
  onRollComplete?: () => void;
}

const SCRIPT_SOURCES = [
  "/dice/libs/three.min.js",
  "/dice/libs/cannon.min.js",
  "/dice/libs/teal.js",
  "/dice/dice.js",
];

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-dice-src="${src}"]`
    );
    if (existing) {
      if (existing.dataset.loaded === "true") return resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.dataset.diceSrc = src;
    script.addEventListener("load", () => {
      script.dataset.loaded = "true";
      resolve();
    }, { once: true });
    script.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
    document.head.appendChild(script);
  });
}

let loadAllPromise: Promise<void> | null = null;
function loadDiceLibrary(): Promise<void> {
  if (loadAllPromise) return loadAllPromise;
  loadAllPromise = (async () => {
    for (const src of SCRIPT_SOURCES) {
      await loadScriptOnce(src);
    }
  })().catch((err) => {
    loadAllPromise = null;
    throw err;
  });
  return loadAllPromise;
}

export default function DiceBoxComponent({
  diceType,
  results,
  onRollSettled,
  onRollComplete,
}: DiceBoxComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<DiceBoxInstance | null>(null);
  const rolledRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadDiceLibrary()
      .then(() => {
        if (cancelled) return;
        if (!containerRef.current) return;
        if (!window.DICE) {
          setError("Dice library loaded but DICE global missing");
          return;
        }
        boxRef.current = new window.DICE.dice_box(containerRef.current);
        setReady(true);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(String(err));
      });

    return () => {
      cancelled = true;
      try {
        boxRef.current?.clear();
      } catch {
        // ignore
      }
      boxRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || rolledRef.current || results.length === 0) return;
    const box = boxRef.current;
    if (!box) return;

    rolledRef.current = true;
    const forced = [...results];
    box.setDice(`${results.length}${diceType}`);
    box.start_throw(
      () => forced,
      () => {
        onRollSettled?.();
        if (onRollComplete) setTimeout(onRollComplete, 2500);
      }
    );
  }, [ready, results, diceType, onRollSettled, onRollComplete]);

  return (
    <>
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ width: "100%", height: "100%" }}
      />
      {!ready && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-sm text-white/70 animate-pulse">Loading dice...</p>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-lg bg-red-900/90 p-4 text-white max-w-sm">
            <p className="font-bold">Dice Error</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </div>
      )}
    </>
  );
}
