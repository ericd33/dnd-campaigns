"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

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

interface DicePresetButtonProps {
  preset: Preset;
  onRoll: (preset: Preset) => void;
  isRolling: boolean;
}

export function DicePresetButton({
  preset,
  onRoll,
  isRolling,
}: DicePresetButtonProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(preset.name);

  const updatePreset = useMutation(api.dicePresets.update);
  const removePreset = useMutation(api.dicePresets.remove);

  const handleSaveEdit = async () => {
    if (!editName.trim()) return;

    try {
      await updatePreset({
        id: preset._id,
        name: editName.trim(),
      });
      setIsEditing(false);
      setShowMenu(false);
    } catch (error) {
      console.error("Failed to update preset:", error);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete preset "${preset.name}"?`)) return;

    try {
      await removePreset({ id: preset._id });
    } catch (error) {
      console.error("Failed to delete preset:", error);
    }
  };

  const diceNotation = `${preset.count}${preset.diceType}${
    preset.modifier >= 0 ? "+" : ""
  }${preset.modifier !== 0 ? preset.modifier : ""}`;

  if (isEditing) {
    return (
      <div className="bg-slate-700 rounded-lg p-2">
        <input
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          className="w-full bg-slate-600 text-white px-2 py-1 rounded text-sm mb-2"
          autoFocus
        />
        <div className="flex gap-2">
          <button
            onClick={handleSaveEdit}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs font-medium"
          >
            Save
          </button>
          <button
            onClick={() => {
              setIsEditing(false);
              setEditName(preset.name);
            }}
            className="flex-1 bg-slate-600 hover:bg-slate-500 text-white px-2 py-1 rounded text-xs font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => onRoll(preset)}
        disabled={isRolling}
        className="w-full flex items-center justify-between bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:opacity-50 rounded-lg p-3 transition-colors group"
      >
        <div className="text-left">
          <p className="font-medium text-sm">{preset.name}</p>
          <p className="text-xs text-slate-400">{diceNotation}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-amber-500 font-bold text-lg group-hover:scale-110 transition-transform">
            {preset.diceType.toUpperCase()}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
            </svg>
          </button>
        </div>
      </button>

      {/* Context Menu */}
      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />
          <div className="absolute right-0 top-full mt-1 w-32 bg-slate-700 border border-slate-600 rounded-lg shadow-xl z-50 overflow-hidden">
            <button
              onClick={() => {
                setIsEditing(true);
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-600 transition-colors"
            >
              Edit
            </button>
            <button
              onClick={() => {
                handleDelete();
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-slate-600 transition-colors"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}
