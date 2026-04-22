"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { isNatural1, isNatural20 } from "./diceUtils";

interface DiceRollHistoryProps {
  campaignId: Id<"campaigns">;
  pendingRollId?: Id<"diceRolls"> | null;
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

export function DiceRollHistory({
  campaignId,
  pendingRollId,
}: DiceRollHistoryProps) {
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
    <div className="flex-1 overflow-y-auto px-2 py-1 divide-y divide-slate-700/50">
      {(rolls as DiceRoll[]).map((roll) => {
        const isPending = roll._id === pendingRollId;
        const nat20 = !isPending && isNatural20(roll);
        const nat1 = !isPending && isNatural1(roll);
        const notation = `${roll.count}${roll.diceType}${
          roll.modifier !== 0
            ? `${roll.modifier >= 0 ? "+" : ""}${roll.modifier}`
            : ""
        }`;
        return (
          <div
            key={roll._id}
            className="flex items-center gap-2 py-1 text-xs hover:bg-slate-700/40 rounded px-1"
            title={
              isPending
                ? undefined
                : `${roll.userName ?? "Unknown"} • ${notation} = [${roll.results.join(
                    ", "
                  )}] • ${formatTime(roll.createdAt)}`
            }
          >
            <span className="text-slate-400 truncate max-w-[70px]">
              {roll.userName ?? "?"}
            </span>
            <span className="text-slate-500">{notation}</span>
            {!isPending && (
              <span className="text-slate-600 truncate">
                [{roll.results.join(",")}]
              </span>
            )}
            <span className="flex-1" />
            {isPending ? (
              <span className="flex items-center gap-1 text-amber-400">
                <div className="w-3 h-3 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-[11px]">Rolling…</span>
              </span>
            ) : (
              <span
                className={`font-bold tabular-nums ${
                  nat20
                    ? "text-green-400"
                    : nat1
                    ? "text-red-400"
                    : "text-amber-500"
                }`}
              >
                {roll.total}
                {nat20 && <span className="ml-1 text-[10px]">NAT20</span>}
                {nat1 && <span className="ml-1 text-[10px]">CRIT FAIL</span>}
              </span>
            )}
            <span className="text-[10px] text-slate-600 flex-shrink-0 w-10 text-right">
              {formatTime(roll.createdAt)}
            </span>
          </div>
        );
      })}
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

