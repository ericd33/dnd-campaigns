"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface BioFeatureProps {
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

export default function BioFeature({
  config,
  value,
  isEditable,
  characterId,
}: BioFeatureProps) {
  if (!isEditable) {
    return (
      <div>
        <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
          {value?.textValue ? (
            <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {value.textValue}
            </p>
          ) : (
            <p className="text-slate-400 italic">No backstory written yet.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <BioEditor
      config={config}
      initialValue={value?.textValue ?? ""}
      characterId={characterId}
    />
  );
}

function BioEditor({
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
        <textarea
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          maxLength={config.config?.maxLength}
          rows={6}
          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:focus:ring-amber-800 outline-none resize-none"
          placeholder="Write your character's backstory..."
        />
        <div className="flex justify-between items-center mt-1">
          {config.config?.maxLength && (
            <span className="text-xs text-slate-400">
              {localValue.length}/{config.config.maxLength}
            </span>
          )}
          {isSaving && (
            <span className="text-xs text-slate-400">Saving...</span>
          )}
        </div>
      </div>
    </div>
  );
}
