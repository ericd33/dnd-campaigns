"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface LayerPanelProps {
  sceneId: Id<"scenes"> | null;
  selectedAssetId: Id<"canvasAssets"> | null;
  onSelectAsset: (id: Id<"canvasAssets"> | null) => void;
}

export function LayerPanel({
  sceneId,
  selectedAssetId,
  onSelectAsset,
}: LayerPanelProps) {
  const assets = useQuery(
    api.canvasAssets.listByScene,
    sceneId ? { sceneId } : "skip"
  );

  const moveLayerUp = useMutation(api.canvasAssets.moveLayerUp);
  const moveLayerDown = useMutation(api.canvasAssets.moveLayerDown);
  const toggleLock = useMutation(api.canvasAssets.toggleLock);
  const toggleVisibility = useMutation(api.canvasAssets.toggleVisibility);
  const removeAsset = useMutation(api.canvasAssets.remove);

  if (!sceneId) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-slate-400 text-sm text-center">
          Select a scene to manage layers
        </p>
      </div>
    );
  }

  if (assets === undefined) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-slate-400 text-sm">Loading...</p>
      </div>
    );
  }

  // Sort by zIndex descending (top layers first)
  const sortedAssets = [...assets].sort((a, b) => b.zIndex - a.zIndex);

  const handleMoveUp = async (assetId: Id<"canvasAssets">) => {
    try {
      await moveLayerUp({ id: assetId });
    } catch (error) {
      console.error("Failed to move layer up:", error);
    }
  };

  const handleMoveDown = async (assetId: Id<"canvasAssets">) => {
    try {
      await moveLayerDown({ id: assetId });
    } catch (error) {
      console.error("Failed to move layer down:", error);
    }
  };

  const handleToggleLock = async (assetId: Id<"canvasAssets">) => {
    try {
      await toggleLock({ id: assetId });
    } catch (error) {
      console.error("Failed to toggle lock:", error);
    }
  };

  const handleToggleVisibility = async (assetId: Id<"canvasAssets">) => {
    try {
      await toggleVisibility({ id: assetId });
    } catch (error) {
      console.error("Failed to toggle visibility:", error);
    }
  };

  const handleDelete = async (assetId: Id<"canvasAssets">) => {
    if (!confirm("Remove this asset from the canvas?")) return;

    try {
      await removeAsset({ id: assetId });
      if (selectedAssetId === assetId) {
        onSelectAsset(null);
      }
    } catch (error) {
      console.error("Failed to delete asset:", error);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {sortedAssets.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-slate-400 text-sm text-center">
            No assets on canvas. Add some from the Assets tab.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {sortedAssets.map((asset, index) => (
            <div
              key={asset._id}
              onClick={() => onSelectAsset(asset._id)}
              className={`flex items-center gap-2 p-2 border-b border-slate-700 cursor-pointer hover:bg-slate-700/50 transition-colors ${
                selectedAssetId === asset._id ? "bg-slate-700" : ""
              }`}
            >
              {/* Thumbnail */}
              <div className="w-10 h-10 bg-slate-600 rounded overflow-hidden shrink-0">
                {asset.imageUrl ? (
                  <img
                    src={asset.imageUrl}
                    alt={asset.assetName}
                    className={`w-full h-full object-cover ${
                      !asset.isVisible ? "opacity-30" : ""
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <svg
                      className="w-5 h-5"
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
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    !asset.isVisible ? "text-slate-500" : ""
                  }`}
                >
                  {asset.assetName}
                </p>
                <p className="text-xs text-slate-400">
                  {asset.characterId ? "Player token" : ""}
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-1 shrink-0">
                {/* Move Up */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveUp(asset._id);
                  }}
                  disabled={index === 0}
                  className="p-1 text-slate-400 hover:text-white disabled:text-slate-600 transition-colors"
                  title="Move up"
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
                      d="M5 15l7-7 7 7"
                    />
                  </svg>
                </button>

                {/* Move Down */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveDown(asset._id);
                  }}
                  disabled={index === sortedAssets.length - 1}
                  className="p-1 text-slate-400 hover:text-white disabled:text-slate-600 transition-colors"
                  title="Move down"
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
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Lock Toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleLock(asset._id);
                  }}
                  className={`p-1 transition-colors ${
                    asset.isLocked
                      ? "text-red-400 hover:text-red-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title={asset.isLocked ? "Unlock" : "Lock"}
                >
                  {asset.isLocked ? (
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
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  ) : (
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
                        d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                      />
                    </svg>
                  )}
                </button>

                {/* Visibility Toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleVisibility(asset._id);
                  }}
                  className={`p-1 transition-colors ${
                    !asset.isVisible
                      ? "text-purple-400 hover:text-purple-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title={asset.isVisible ? "Hide" : "Show"}
                >
                  {asset.isVisible ? (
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
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  ) : (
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
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  )}
                </button>

                {/* Delete */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(asset._id);
                  }}
                  className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                  title="Remove from canvas"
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
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
