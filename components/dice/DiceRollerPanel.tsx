"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { DicePresetButton } from "./DicePresetButton";
// import { ThreeDiceScene } from "./ThreeDiceScene"; // Replaced with DiceDrawer in CanvasPage

interface DiceRollerPanelProps {
  campaignId: Id<"campaigns">;
}

type DiceType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";

interface Preset {
  _id: Id<"dicePresets">;
  _creationTime: number;
  userId: Id<"users">;
  name: string;
  diceType: DiceType;
  count: number;
  modifier: number;
  order: number;
}

const DICE_TYPES: DiceType[] = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];

export function DiceRollerPanel({ campaignId }: DiceRollerPanelProps) {
  const [customInput, setCustomInput] = useState("");
  const [selectedDice, setSelectedDice] = useState<DiceType>("d20");
  const [diceCount, setDiceCount] = useState(1);
  const [modifier, setModifier] = useState(0);
  const [label, setLabel] = useState("");
  const [isRolling, setIsRolling] = useState(false);
  const [lastRollResult, setLastRollResult] = useState<{
    diceType: DiceType;
    count: number;
    results: number[];
    total: number;
    modifier: number;
  } | null>(null);
  const [showDice, setShowDice] = useState(false);
  const [showPresetForm, setShowPresetForm] = useState(false);
  const [presetName, setPresetName] = useState("");

  const presets = useQuery(api.dicePresets.list, {});
  const roll = useMutation(api.diceRolls.roll);
  const createPreset = useMutation(api.dicePresets.create);

  const parseDiceNotation = (
    input: string
  ): { count: number; type: DiceType; modifier: number } | null => {
    const match = input
      .toLowerCase()
      .trim()
      .match(/^(\d+)?d(\d+)([+-]\d+)?$/);
    if (!match) return null;

    const count = match[1] ? parseInt(match[1]) : 1;
    const sides = parseInt(match[2]);
    const mod = match[3] ? parseInt(match[3]) : 0;

    // Map sides to dice type
    const diceTypeMap: Record<number, DiceType> = {
      4: "d4",
      6: "d6",
      8: "d8",
      10: "d10",
      12: "d12",
      20: "d20",
      100: "d100",
    };

    const diceType = diceTypeMap[sides];
    if (!diceType) return null;

    return { count, type: diceType, modifier: mod };
  };

  const handleRoll = async (
    type: DiceType,
    count: number,
    mod: number,
    rollLabel?: string
  ) => {
    setIsRolling(true);

    try {
      const result = await roll({
        campaignId,
        diceType: type,
        count,
        modifier: mod,
        label: rollLabel,
      });

      setLastRollResult({
        diceType: type,
        count,
        results: result.results,
        total: result.total,
        modifier: mod,
      });
      setShowDice(true);
    } catch (error) {
      console.error("Failed to roll dice:", error);
    } finally {
      setIsRolling(false);
    }
  };

  const handleClearDice = () => {
    setShowDice(false);
  };

  const handleCustomRoll = () => {
    const parsed = parseDiceNotation(customInput);
    if (!parsed) {
      alert("Invalid dice notation. Use format like 2d6+3 or d20");
      return;
    }
    handleRoll(parsed.type, parsed.count, parsed.modifier, label || undefined);
  };

  const handleQuickRoll = () => {
    handleRoll(selectedDice, diceCount, modifier, label || undefined);
  };

  const handleSavePreset = async () => {
    if (!presetName.trim()) return;

    try {
      await createPreset({
        name: presetName.trim(),
        diceType: selectedDice,
        count: diceCount,
        modifier,
      });
      setShowPresetForm(false);
      setPresetName("");
    } catch (error) {
      console.error("Failed to save preset:", error);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* 3D Dice Animation moved to CanvasPage overlay */}

      {/* Custom Input */}
      <div className="p-3 border-b border-slate-700">
        <label className="block text-xs text-slate-400 mb-1">
          Dice Notation
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCustomRoll()}
            placeholder="e.g., 2d6+3"
            className="flex-1 bg-slate-700 text-white px-3 py-2 rounded text-sm"
          />
          <button
            onClick={handleCustomRoll}
            disabled={isRolling || !customInput}
            className="bg-amber-600 hover:bg-amber-700 disabled:bg-slate-600 text-white px-4 py-2 rounded font-medium text-sm transition-colors"
          >
            Roll
          </button>
        </div>
      </div>

      {/* Quick Dice Selection */}
      <div className="p-3 border-b border-slate-700">
        <label className="block text-xs text-slate-400 mb-2">Quick Roll</label>

        {/* Dice Type Grid */}
        <div className="grid grid-cols-4 gap-1 mb-3">
          {DICE_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => setSelectedDice(type)}
              className={`px-2 py-1.5 rounded text-sm font-medium transition-colors ${
                selectedDice === type
                  ? "bg-amber-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Count and Modifier */}
        <div className="flex gap-2 mb-3">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Count</label>
            <input
              type="number"
              value={diceCount}
              onChange={(e) =>
                setDiceCount(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))
              }
              min={1}
              max={100}
              className="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Modifier</label>
            <input
              type="number"
              value={modifier}
              onChange={(e) => setModifier(parseInt(e.target.value) || 0)}
              className="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm"
            />
          </div>
        </div>

        {/* Label */}
        <div className="mb-3">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Roll label (optional)"
            className="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm"
          />
        </div>

        {/* Roll Button */}
        <div className="flex gap-2">
          <button
            onClick={handleQuickRoll}
            disabled={isRolling}
            className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-600 text-white px-4 py-2 rounded font-medium transition-colors"
          >
            {isRolling ? "Rolling..." : `Roll ${diceCount}${selectedDice}${modifier >= 0 ? "+" : ""}${modifier !== 0 ? modifier : ""}`}
          </button>
          <button
            onClick={() => setShowPresetForm(true)}
            className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded transition-colors"
            title="Save as preset"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
              />
            </svg>
          </button>
        </div>

        {/* Save Preset Form */}
        {showPresetForm && (
          <div className="mt-3 p-3 bg-slate-700/50 rounded">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name"
              className="w-full bg-slate-600 text-white px-3 py-2 rounded text-sm mb-2"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleSavePreset}
                disabled={!presetName.trim()}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white px-3 py-1.5 rounded text-sm font-medium"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setShowPresetForm(false);
                  setPresetName("");
                }}
                className="flex-1 bg-slate-600 hover:bg-slate-500 text-white px-3 py-1.5 rounded text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Last Roll Result */}
      {lastRollResult && (
        <div className="p-3 border-b border-slate-700 bg-slate-750">
          <div className="text-center">
            <p className="text-xs text-slate-400 mb-1">Last Roll</p>
            <p className="text-3xl font-bold text-amber-500">
              {lastRollResult.total}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              [{lastRollResult.results.join(", ")}]
              {lastRollResult.modifier !== 0 &&
                ` ${lastRollResult.modifier >= 0 ? "+" : ""}${lastRollResult.modifier}`}
            </p>
          </div>
        </div>
      )}

      {/* Saved Presets */}
      <div className="flex-1 overflow-y-auto p-3">
        <h3 className="text-xs text-slate-400 uppercase tracking-wide mb-2">
          Saved Presets
        </h3>
        {presets === undefined ? (
          <p className="text-slate-500 text-sm">Loading...</p>
        ) : presets.length === 0 ? (
          <p className="text-slate-500 text-sm">
            No presets saved. Create one above!
          </p>
        ) : (
          <div className="space-y-2">
            {(presets as Preset[]).map((preset) => (
              <DicePresetButton
                key={preset._id}
                preset={preset}
                onRoll={(p) =>
                  handleRoll(p.diceType, p.count, p.modifier, p.name)
                }
                isRolling={isRolling}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
