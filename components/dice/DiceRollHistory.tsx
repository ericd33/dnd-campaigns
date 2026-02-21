"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface DiceRollHistoryProps {
  campaignId: Id<"campaigns">;
}

type DiceType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";

interface DiceRoll {
  _id: Id<"diceRolls">;
  _creationTime: number;
  campaignId: Id<"campaigns">;
  userId: Id<"users">;
  userName?: string;
  diceType: DiceType;
  count: number;
  results: number[];
  total: number;
  modifier: number;
  label?: string;
  createdAt: number;
}

export function DiceRollHistory({ campaignId }: DiceRollHistoryProps) {
  const rolls = useQuery(api.diceRolls.listRecent, {
    campaignId,
    limit: 50,
  });

  if (rolls === undefined) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-slate-400 text-sm">Loading...</p>
      </div>
    );
  }

  if (rolls.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-slate-400 text-sm text-center">
          No dice have been rolled yet. Be the first!
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      {(rolls as DiceRoll[]).map((roll) => (
        <div
          key={roll._id}
          className="bg-slate-700/50 rounded-lg p-3 border border-slate-600/50 hover:bg-slate-700/70 transition-colors"
        >
          {/* Header with avatar and name */}
          <div className="flex items-start gap-2 mb-2">
            <div className="flex-shrink-0 w-7 h-7 bg-slate-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
              {(roll.userName ?? "?").charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  {roll.userName ?? "Unknown"}
                </span>
                <span className="text-xs text-slate-500 flex-shrink-0">
                  {formatTime(roll.createdAt)}
                </span>
              </div>
              {roll.label && (
                <p className="text-xs text-slate-400 mt-0.5">{roll.label}</p>
              )}
            </div>
          </div>

          {/* Roll details and result */}
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-xs text-slate-400 leading-snug">
                {roll.count}
                {roll.diceType}
                {roll.modifier !== 0 &&
                  ` ${roll.modifier >= 0 ? "+" : ""}${roll.modifier}`}
              </div>
              <div className="text-xs text-slate-500">
                [{roll.results.join(", ")}]
              </div>
            </div>

            {/* Result number - large and prominent */}
            <div className="text-right">
              <div
                className={`text-2xl font-bold ${
                  isNatural20(roll)
                    ? "text-green-400"
                    : isNatural1(roll)
                    ? "text-red-400"
                    : "text-amber-500"
                }`}
              >
                {roll.total}
              </div>

              {/* Natural 20/1 indicator */}
              {isNatural20(roll) && (
                <span className="text-xs text-green-400 font-bold">
                  NATURAL 20!
                </span>
              )}
              {isNatural1(roll) && (
                <span className="text-xs text-red-400 font-bold">
                  CRITICAL FAIL!
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  // Less than a minute
  if (diff < 60000) {
    return "Just now";
  }

  // Less than an hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes}m ago`;
  }

  // Less than a day
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours}h ago`;
  }

  // Same year
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  // Different year
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

interface Roll {
  diceType: string;
  count: number;
  results: number[];
}

function isNatural20(roll: Roll): boolean {
  return roll.diceType === "d20" && roll.count === 1 && roll.results[0] === 20;
}

function isNatural1(roll: Roll): boolean {
  return roll.diceType === "d20" && roll.count === 1 && roll.results[0] === 1;
}
