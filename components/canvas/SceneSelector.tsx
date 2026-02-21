"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface Scene {
  _id: Id<"scenes">;
  _creationTime: number;
  campaignId: Id<"campaigns">;
  name: string;
  width: number;
  height: number;
  backgroundImageStorageId?: Id<"_storage">;
  backgroundImageUrl?: string;
  isActive: boolean;
  createdAt: number;
}

interface SceneSelectorProps {
  campaignId: Id<"campaigns">;
  scenes: Scene[];
  activeSceneId: Id<"scenes"> | null;
}

export function SceneSelector({
  campaignId,
  scenes,
  activeSceneId,
}: SceneSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSceneName, setNewSceneName] = useState("");
  const [newSceneWidth, setNewSceneWidth] = useState(1920);
  const [newSceneHeight, setNewSceneHeight] = useState(1080);
  const [isCreating, setIsCreating] = useState(false);

  const createScene = useMutation(api.scenes.create);
  const setActiveScene = useMutation(api.scenes.setActive);
  const removeScene = useMutation(api.scenes.remove);

  const handleCreateScene = async () => {
    if (!newSceneName.trim()) return;

    setIsCreating(true);
    try {
      const sceneId = await createScene({
        campaignId,
        name: newSceneName.trim(),
        width: newSceneWidth,
        height: newSceneHeight,
      });

      // Auto-activate new scene
      await setActiveScene({ sceneId });

      setShowCreateForm(false);
      setNewSceneName("");
      setNewSceneWidth(1920);
      setNewSceneHeight(1080);
    } catch (error) {
      console.error("Failed to create scene:", error);
      alert("Failed to create scene");
    } finally {
      setIsCreating(false);
    }
  };

  const handleSetActive = async (sceneId: Id<"scenes">) => {
    try {
      await setActiveScene({ sceneId });
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to set active scene:", error);
    }
  };

  const handleDeleteScene = async (sceneId: Id<"scenes">, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this scene? This will also remove all assets placed on it.")) {
      return;
    }

    try {
      await removeScene({ id: sceneId });
    } catch (error) {
      console.error("Failed to delete scene:", error);
      alert("Failed to delete scene");
    }
  };

  const activeScene = scenes.find((s) => s._id === activeSceneId);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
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
            d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
          />
        </svg>
        {activeScene ? activeScene.name : "Select Scene"}
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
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

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50">
          {/* Scene List */}
          <div className="max-h-64 overflow-y-auto">
            {scenes.length === 0 ? (
              <p className="p-3 text-slate-400 text-sm text-center">
                No scenes yet
              </p>
            ) : (
              scenes.map((scene) => (
                <div
                  key={scene._id}
                  onClick={() => handleSetActive(scene._id)}
                  className={`flex items-center justify-between p-3 cursor-pointer hover:bg-slate-700 transition-colors ${
                    scene._id === activeSceneId ? "bg-slate-700" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {scene._id === activeSceneId && (
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                    )}
                    <div>
                      <p className="text-sm font-medium">{scene.name}</p>
                      <p className="text-xs text-slate-400">
                        {scene.width} x {scene.height}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDeleteScene(scene._id, e)}
                    className="p-1 text-slate-400 hover:text-red-400 transition-colors"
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
              ))
            )}
          </div>

          {/* Create Scene Form */}
          {showCreateForm ? (
            <div className="p-3 border-t border-slate-700">
              <input
                type="text"
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder="Scene name"
                className="w-full bg-slate-700 text-white px-3 py-2 rounded mb-2 text-sm"
                autoFocus
              />
              <div className="flex gap-2 mb-2">
                <input
                  type="number"
                  value={newSceneWidth}
                  onChange={(e) => setNewSceneWidth(parseInt(e.target.value) || 1920)}
                  placeholder="Width"
                  className="flex-1 bg-slate-700 text-white px-3 py-2 rounded text-sm"
                />
                <span className="text-slate-400 self-center">x</span>
                <input
                  type="number"
                  value={newSceneHeight}
                  onChange={(e) => setNewSceneHeight(parseInt(e.target.value) || 1080)}
                  placeholder="Height"
                  className="flex-1 bg-slate-700 text-white px-3 py-2 rounded text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateScene}
                  disabled={isCreating || !newSceneName.trim()}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white px-3 py-1.5 rounded text-sm font-medium"
                >
                  {isCreating ? "Creating..." : "Create"}
                </button>
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewSceneName("");
                  }}
                  className="flex-1 bg-slate-600 hover:bg-slate-500 text-white px-3 py-1.5 rounded text-sm font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="p-2 border-t border-slate-700">
              <button
                onClick={() => setShowCreateForm(true)}
                className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 rounded text-sm font-medium transition-colors"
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
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                New Scene
              </button>
            </div>
          )}
        </div>
      )}

      {/* Click outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
