"use client";

import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState } from "react";

interface PictureFeatureProps {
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

export default function PictureFeature({
  config,
  value,
  isEditable,
  characterId,
}: PictureFeatureProps) {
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
      <div>
        <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
          {config.label}
          {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
        </label>
        {value?.imageUrl ? (
          <img
            src={value.imageUrl}
            alt="Character portrait"
            className="w-full max-w-md h-auto rounded-xl object-cover shadow-lg"
          />
        ) : (
          <div className="w-full max-w-md h-64 bg-slate-200 dark:bg-slate-700 rounded-xl flex items-center justify-center">
            <span className="text-slate-400">No portrait uploaded</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
        {config.label}
        {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
      </label>
      <div className="flex flex-col items-start gap-4">
        {value?.imageUrl ? (
          <img
            src={value.imageUrl}
            alt="Character portrait"
            className="w-full max-w-md h-auto rounded-xl object-cover shadow-lg"
          />
        ) : (
          <div className="w-full max-w-md h-64 bg-slate-200 dark:bg-slate-700 rounded-xl flex items-center justify-center">
            <span className="text-slate-400">No portrait uploaded</span>
          </div>
        )}
        <label className="cursor-pointer bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
          {isUploading ? "Uploading..." : value?.imageUrl ? "Change Portrait" : "Upload Portrait"}
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
            disabled={isUploading}
          />
        </label>
      </div>
    </div>
  );
}
