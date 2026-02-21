"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface StatFeatureProps {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
    config?: { minValue?: number; maxValue?: number };
  };
  value?: {
    numberValue?: number;
  };
  isEditable: boolean;
  characterId: Id<"characters">;
}

export default function StatFeature({
  config,
  value,
  isEditable,
  characterId,
}: StatFeatureProps) {
  // Calculate modifier (D&D style)
  const modifier = value?.numberValue !== undefined
    ? Math.floor((value.numberValue - 10) / 2)
    : null;

  if (!isEditable) {
    return (
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-lg flex flex-col items-center justify-center border-2 border-slate-300 dark:border-slate-600">
          <span className="text-2xl font-bold text-slate-800 dark:text-slate-200">
            {value?.numberValue ?? "—"}
          </span>
          {modifier !== null && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {modifier >= 0 ? `+${modifier}` : modifier}
            </span>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-500 dark:text-slate-400">
            {config.label}
            {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
          </label>
        </div>
      </div>
    );
  }

  return (
    <StatEditor
      config={config}
      initialValue={value?.numberValue}
      characterId={characterId}
    />
  );
}

function StatEditor({
  config,
  initialValue,
  characterId,
}: {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
    config?: { minValue?: number; maxValue?: number };
  };
  initialValue?: number;
  characterId: Id<"characters">;
}) {
  const upsertValue = useMutation(api.featureValues.upsert);
  const [localValue, setLocalValue] = useState(initialValue?.toString() ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const handleBlur = async () => {
    const numValue = localValue ? parseInt(localValue) : undefined;
    if (numValue !== initialValue) {
      setIsSaving(true);
      try {
        await upsertValue({
          characterId,
          featureConfigId: config._id,
          numberValue: numValue,
        });
      } catch (error) {
        console.error("Failed to save:", error);
      }
      setIsSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <input
          type="number"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          min={config.config?.minValue}
          max={config.config?.maxValue}
          className="w-16 h-16 bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-lg text-center text-2xl font-bold text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:focus:ring-amber-800 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        {isSaving && (
          <span className="absolute -bottom-4 left-0 right-0 text-center text-xs text-slate-400">
            Saving...
          </span>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        {config.config?.minValue !== undefined && config.config?.maxValue !== undefined && (
          <span className="text-xs text-slate-400">
            ({config.config.minValue}–{config.config.maxValue})
          </span>
        )}
      </div>
    </div>
  );
}
