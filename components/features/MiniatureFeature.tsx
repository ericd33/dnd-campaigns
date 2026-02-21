"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface MiniatureFeatureProps {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
  };
  value?: {
    imageUrl?: string;
  };
  isEditable: boolean;
  characterId: Id<"characters">;
}

export default function MiniatureFeature({
  config,
  value,
  isEditable,
  characterId,
}: MiniatureFeatureProps) {
  const generateUploadUrl = useMutation(api.storage.generateUploadUrl);
  const setImage = useMutation(api.featureValues.setImage);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await result.json();
      await setImage({
        characterId,
        featureConfigId: config._id,
        imageStorageId: storageId,
      });
    } catch (error) {
      console.error("Failed to upload:", error);
    }
    setIsUploading(false);
  };

  if (!isEditable) {
    return (
      <div className="flex items-center gap-4">
        {value?.imageUrl ? (
          <img
            src={value.imageUrl}
            alt="Character token"
            className="w-16 h-16 rounded-full object-cover border-2 border-slate-300 dark:border-slate-600 shadow"
          />
        ) : (
          <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center border-2 border-slate-300 dark:border-slate-600">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        )}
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
    <div className="flex items-center gap-4">
      <div className="relative">
        {value?.imageUrl ? (
          <img
            src={value.imageUrl}
            alt="Character token"
            className="w-16 h-16 rounded-full object-cover border-2 border-slate-300 dark:border-slate-600 shadow"
          />
        ) : (
          <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center border-2 border-slate-300 dark:border-slate-600">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        )}
        <label className="absolute -bottom-1 -right-1 w-6 h-6 bg-amber-600 hover:bg-amber-700 rounded-full flex items-center justify-center cursor-pointer shadow">
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
            disabled={isUploading}
          />
        </label>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        <span className="text-xs text-slate-400">
          {isUploading ? "Uploading..." : "Click + to upload"}
        </span>
      </div>
    </div>
  );
}
