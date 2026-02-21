"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface PositiveAttributeFeatureProps {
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

export default function PositiveAttributeFeature({
  config,
  value,
  isEditable,
  characterId,
}: PositiveAttributeFeatureProps) {
  if (!isEditable) {
    return (
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
        <label className="block text-sm font-medium text-green-700 dark:text-green-400 mb-1">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        <p className="text-green-800 dark:text-green-300">
          {value?.textValue || <span className="text-green-400 italic">Not set</span>}
        </p>
      </div>
    );
  }

  return (
    <PositiveAttributeEditor
      config={config}
      initialValue={value?.textValue ?? ""}
      characterId={characterId}
    />
  );
}

function PositiveAttributeEditor({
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
    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
      <label className="block text-sm font-medium text-green-700 dark:text-green-400 mb-1">
        {config.label}
        {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
      </label>
      <div className="relative">
        <input
          type="text"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleBlur}
          maxLength={config.config?.maxLength ?? 200}
          className="w-full bg-white dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded-lg px-3 py-2 text-green-800 dark:text-green-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 dark:focus:ring-green-800 outline-none"
          placeholder="Enter a positive trait..."
        />
        {isSaving && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-green-400">
            Saving...
          </span>
        )}
      </div>
    </div>
  );
}
