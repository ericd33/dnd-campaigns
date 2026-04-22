interface DiceUIProps {
  result: number | null;
  rolling: boolean;
  onRoll: () => void;
}

export default function DiceUI({ result, rolling, onRoll }: DiceUIProps) {
  const isNat20 = result === 20;
  const isNat1 = result === 1;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between py-8">
      {/* Result display */}
      <div className="flex flex-col items-center gap-1">
        {result !== null && !rolling && (
          <>
            <span
              className={`text-6xl font-bold drop-shadow-lg ${
                isNat20
                  ? "text-yellow-400"
                  : isNat1
                    ? "text-red-500"
                    : "text-white"
              }`}
            >
              {result}
            </span>
            <span
              className={`text-lg font-semibold ${
                isNat20
                  ? "text-yellow-400"
                  : isNat1
                    ? "text-red-500"
                    : "text-transparent"
              }`}
            >
              {isNat20
                ? "Critical Hit!"
                : isNat1
                  ? "Critical Fail!"
                  : "\u00A0"}
            </span>
          </>
        )}
      </div>

      {/* Roll button */}
      <button
        onClick={onRoll}
        disabled={rolling}
        className={`pointer-events-auto cursor-pointer rounded-lg px-8 py-3 text-lg font-bold text-white shadow-lg transition-all ${
          rolling
            ? "cursor-not-allowed bg-gray-600 opacity-50"
            : "bg-red-700 hover:bg-red-600 active:scale-95"
        }`}
      >
        {rolling ? "Rolling..." : "Roll D20"}
      </button>
    </div>
  );
}
