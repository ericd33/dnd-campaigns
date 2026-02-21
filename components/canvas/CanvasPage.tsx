"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import Link from "next/link";
import { ThreeCanvas } from "./ThreeCanvas";
import { AssetLibrarySidebar } from "./AssetLibrarySidebar";
import { SceneSelector } from "./SceneSelector";
import { LayerPanel } from "./LayerPanel";
import { DiceDrawer } from "../dice/DiceDrawer";
import { DiceRollHistory } from "../dice/DiceRollHistory";
import { ThreeDiceScene } from "../dice/ThreeDiceScene";

interface ActiveRoll {
  results: number[];
}

interface CanvasPageProps {
  campaignId: Id<"campaigns">;
  campaignName: string;
  isGm: boolean;
}

export function CanvasPage({
  campaignId,
  campaignName,
  isGm,
}: CanvasPageProps) {
  const [selectedAssetId, setSelectedAssetId] = useState<
    Id<"canvasAssets"> | null
  >(null);
  const [leftPanelTab, setLeftPanelTab] = useState<"assets" | "layers">(
    "assets"
  );
  const [activeRoll, setActiveRoll] = useState<ActiveRoll | null>(null);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  const activeScene = useQuery(api.scenes.getActive, { campaignId });
  const scenes = useQuery(api.scenes.list, { campaignId });
  const roll = useMutation(api.diceRolls.roll);

  const handleDiceRoll = async () => {
    try {
      const result = await roll({
        campaignId,
        diceType: "d20",
        count: 1,
        modifier: 0,
      });
      setActiveRoll({
        results: result.results,
      });
    } catch (error) {
      console.error("Failed to roll dice:", error);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-900 text-white overflow-hidden">
      {/* Header */}
      <header className="h-12 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <Link
            href={`/campaigns/${campaignId}`}
            className="text-slate-400 hover:text-white transition-colors"
          >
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </Link>
          <h1 className="font-semibold truncate max-w-[200px]">
            {campaignName}
          </h1>
          {activeScene && (
            <span className="text-slate-400 text-sm">
              Scene: {activeScene.name}
            </span>
          )}
        </div>

        {/* Scene Selector (GM only) */}
        {isGm && scenes && (
          <SceneSelector
            campaignId={campaignId}
            scenes={scenes}
            activeSceneId={activeScene?._id ?? null}
          />
        )}
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar (GM only) */}
        {isGm && (
          <aside className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col shrink-0">
            <div className="flex border-b border-slate-700">
              <button
                onClick={() => setLeftPanelTab("assets")}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                  leftPanelTab === "assets"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Assets
              </button>
              <button
                onClick={() => setLeftPanelTab("layers")}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                  leftPanelTab === "layers"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Layers
              </button>
            </div>

            {leftPanelTab === "assets" ? (
              <AssetLibrarySidebar sceneId={activeScene?._id ?? null} />
            ) : (
              <LayerPanel
                sceneId={activeScene?._id ?? null}
                selectedAssetId={selectedAssetId}
                onSelectAsset={setSelectedAssetId}
              />
            )}
          </aside>
        )}

        {/* Main Canvas Area */}
        <main className="flex-1 relative bg-slate-950 overflow-hidden">
          {activeScene ? (
            <ThreeCanvas
              sceneId={activeScene._id}
              sceneWidth={activeScene.width}
              sceneHeight={activeScene.height}
              backgroundImageUrl={activeScene.backgroundImageUrl}
              selectedAssetId={selectedAssetId}
              onSelectAsset={setSelectedAssetId}
              isGm={isGm}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-slate-400 mb-4">No active scene</p>
                {isGm && (
                  <p className="text-slate-500 text-sm">
                    Create a scene to get started
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 3D Dice Overlay - positioned on canvas */}
          {activeRoll && (
            <ThreeDiceScene
              diceType="d20"
              results={activeRoll.results}
              onClear={() => setActiveRoll(null)}
            />
          )}
        </main>

        {/* Right Drawer - Dice & History (collapsible) */}
        <div className="relative">
          {/* Toggle Button */}
          <button
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className="absolute right-0 top-0 h-12 w-12 bg-slate-800 border-l border-slate-700 flex items-center justify-center hover:bg-slate-700 transition-colors z-40"
            title="Toggle dice panel"
          >
            <svg
              className={`w-5 h-5 transition-transform ${
                rightPanelOpen ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          {/* Collapsible Drawer */}
          <aside
            className={`absolute right-0 top-12 bottom-0 w-72 bg-slate-800 border-l border-slate-700 flex flex-col overflow-hidden transition-transform duration-300 z-30 ${
              rightPanelOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            {/* Dice Drawer */}
            <DiceDrawer campaignId={campaignId} onRoll={handleDiceRoll} />

            {/* Divider */}
            <div className="h-px bg-slate-700" />

            {/* Roll History */}
            <div className="flex-1 overflow-y-auto">
              <DiceRollHistory campaignId={campaignId} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
