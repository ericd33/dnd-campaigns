"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface AssetLibrarySidebarProps {
  sceneId: Id<"scenes"> | null;
}

interface GmAsset {
  _id: Id<"gmAssets">;
  _creationTime: number;
  gmId: Id<"users">;
  name: string;
  imageStorageId: Id<"_storage">;
  imageUrl?: string;
  originalWidth: number;
  originalHeight: number;
  tags?: string[];
  createdAt: number;
}

export function AssetLibrarySidebar({ sceneId }: AssetLibrarySidebarProps) {
  const [selectedTag, setSelectedTag] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const droppedFileRef = useRef<File | null>(null);

  const assets = useQuery(api.gmAssets.list, { tag: selectedTag });
  const tags = useQuery(api.gmAssets.listTags, {});
  const generateUploadUrl = useMutation(api.storage.generateUploadUrl);
  const createAsset = useMutation(api.gmAssets.create);
  const createCanvasAsset = useMutation(api.canvasAssets.create);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    droppedFileRef.current = file;
    setShowUploadForm(true);
    setUploadName(file.name.replace(/\.[^/.]+$/, "")); // Remove extension
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    droppedFileRef.current = file;
    setShowUploadForm(true);
    setUploadName(file.name.replace(/\.[^/.]+$/, "")); // Remove extension
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleUpload = async () => {
    const file = droppedFileRef.current || fileInputRef.current?.files?.[0];
    if (!file || !uploadName.trim()) return;

    setIsUploading(true);

    try {
      // Get image dimensions
      const dimensions = await getImageDimensions(file);

      // Upload to storage
      const uploadUrl = await generateUploadUrl();
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const { storageId } = await response.json();

      // Create the asset
      await createAsset({
        name: uploadName.trim(),
        imageStorageId: storageId,
        originalWidth: dimensions.width,
        originalHeight: dimensions.height,
      });

      // Reset form
      setShowUploadForm(false);
      setUploadName("");
      droppedFileRef.current = null;
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload asset");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragStart = (
    e: React.DragEvent,
    asset: GmAsset
  ) => {
    e.dataTransfer.setData(
      "application/json",
      JSON.stringify({
        gmAssetId: asset._id,
        width: asset.originalWidth,
        height: asset.originalHeight,
      })
    );
  };

  const handleAddToCanvas = async (asset: GmAsset) => {
    if (!sceneId) return;

    try {
      await createCanvasAsset({
        sceneId,
        gmAssetId: asset._id,
        x: 100,
        y: 100,
        width: Math.min(asset.originalWidth, 200),
        height: Math.min(asset.originalHeight, 200),
      });
    } catch (error) {
      console.error("Failed to add asset to canvas:", error);
    }
  };

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden transition-colors ${
        isDragOver ? "bg-slate-750" : ""
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleFileDrop}
    >
      {/* Upload Button */}
      <div className="p-3 border-b border-slate-700">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm"
        >
          Upload Asset
        </button>
      </div>

      {/* Drag-over hint */}
      {isDragOver && (
        <div className="absolute inset-0 bg-amber-500/20 border-2 border-dashed border-amber-500 flex items-center justify-center pointer-events-none z-10 rounded">
          <div className="text-center">
            <p className="text-white font-medium">Drop image here</p>
            <p className="text-sm text-amber-200">to upload</p>
          </div>
        </div>
      )}

      {/* Upload Form */}
      {showUploadForm && (
        <div className="p-3 border-b border-slate-700 bg-slate-750">
          <input
            type="text"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
            placeholder="Asset name"
            className="w-full bg-slate-700 text-white px-3 py-2 rounded mb-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={handleUpload}
              disabled={isUploading || !uploadName.trim()}
              className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white px-3 py-1.5 rounded text-sm font-medium"
            >
              {isUploading ? "Uploading..." : "Save"}
            </button>
            <button
              onClick={() => {
                setShowUploadForm(false);
                setUploadName("");
                droppedFileRef.current = null;
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="flex-1 bg-slate-600 hover:bg-slate-500 text-white px-3 py-1.5 rounded text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tag Filter */}
      {tags && tags.length > 0 && (
        <div className="p-3 border-b border-slate-700">
          <select
            value={selectedTag ?? ""}
            onChange={(e) => setSelectedTag(e.target.value || undefined)}
            className="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm"
          >
            <option value="">All assets</option>
            {tags.map((tag: string) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Asset List */}
      <div className="flex-1 overflow-y-auto p-3">
        {assets === undefined ? (
          <p className="text-slate-400 text-sm text-center">Loading...</p>
        ) : assets.length === 0 ? (
          <p className="text-slate-400 text-sm text-center">
            No assets yet. Upload some images to get started.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <div
                key={asset._id}
                draggable
                onDragStart={(e) => handleDragStart(e, asset)}
                onClick={() => handleAddToCanvas(asset)}
                className="group relative aspect-square bg-slate-700 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-amber-500 transition-all"
              >
                {asset.imageUrl ? (
                  <img
                    src={asset.imageUrl}
                    alt={asset.name}
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <svg
                      className="w-8 h-8"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="text-white text-xs truncate">{asset.name}</p>
                </div>
                {/* Add to canvas hint */}
                <div className="absolute inset-0 bg-amber-500/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-xs font-medium bg-black/50 px-2 py-1 rounded">
                    Click to add
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!sceneId && (
        <div className="p-3 bg-amber-900/20 border-t border-amber-700/50">
          <p className="text-amber-400 text-xs text-center">
            Create or select a scene to place assets
          </p>
        </div>
      )}
    </div>
  );
}

// Helper to get image dimensions
function getImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
