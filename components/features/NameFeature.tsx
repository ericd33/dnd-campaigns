"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface NameFeatureProps {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
    config?: { maxLength?: number };
  };
  value?: {
    textValue?: string;
  };
  isEditable: boolean;
  characterId: Id<"characters">;
}

export default function NameFeature({
  config,
  value,
  isEditable,
  characterId,
}: NameFeatureProps) {
  if (!isEditable) {
    return (
      <div>
        <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          {value?.textValue || <span className="text-slate-400 italic">Not set</span>}
        </p>
      </div>
    );
  }

  return (
    <NameEditor
      config={config}
      initialValue={value?.textValue ?? ""}
      characterId={characterId}
    />
  );
}

function NameEditor({
  config,
  initialValue,
  characterId,
}: {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
    config?: { maxLength?: number };
  };
  initialValue: string;
  characterId: Id<"characters">;
}) {
  const upsertValue = useMutation(api.featureValues.upsert);
  const [localValue, setLocalValue] = useState(initialValue);
  const [isSaving, setIsSaving] = useState(false);

  const handleBlur = async () => {
    if (localValue !== initialValue) {
      setIsSaving(true);
      try {
        await upsertValue({
          characterId,
          featureConfigId: config._id,
          textValue: localValue || undefined,
        });
      } catch (error) {
        console.error("Failed to save:", error);
      }
      setIsSaving(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
        {config.label}
        {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
      </label>
      <div className="relative">
        <input
          type="text"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          maxLength={config.config?.maxLength}
          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-2 text-xl font-bold text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:focus:ring-amber-800 outline-none"
          placeholder="Enter name..."
        />
        {isSaving && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            Saving...
          </span>
        )}
      </div>
    </div>
  );
}
