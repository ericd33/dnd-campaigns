"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import Link from "next/link";
import { ThreeCanvas } from "./ThreeCanvas";
import { AssetContextMenu } from "./AssetContextMenu";
import { AssetLibrarySidebar } from "./AssetLibrarySidebar";
import { SceneSelector } from "./SceneSelector";
import { LayerPanel } from "./LayerPanel";
import { DiceDrawer } from "../dice/DiceDrawer";
import type { DiceType } from "../dice/DiceDrawer";
import { DiceRollHistory } from "../dice/DiceRollHistory";
import { ThreeDiceScene } from "../dice/ThreeDiceScene";
import { useDiceSounds } from "../dice/useDiceSounds";
import { isNatural1, isNatural20 } from "../dice/diceUtils";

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
  const [dismissedRollId, setDismissedRollId] =
    useState<Id<"diceRolls"> | null>(null);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [resizeMode, setResizeMode] = useState(false);
  const [assetMenu, setAssetMenu] = useState<{
    assetId: Id<"canvasAssets">;
    x: number;
    y: number;
  } | null>(null);

  const activeScene = useQuery(api.scenes.getActive, { campaignId });
  const scenes = useQuery(api.scenes.list, { campaignId });
  const latestRoll = useQuery(api.diceRolls.getLatest, { campaignId });
  const roll = useMutation(api.diceRolls.roll);

  // Latch the roll that existed when we first loaded the page so we don't
  // auto-replay an old animation on mount.
  const [baselineRollId, setBaselineRollId] = useState<
    Id<"diceRolls"> | null | undefined
  >(undefined);
  if (latestRoll !== undefined && baselineRollId === undefined) {
    setBaselineRollId(latestRoll?._id ?? null);
  }

  const shouldShowRoll =
    latestRoll &&
    baselineRollId !== undefined &&
    latestRoll._id !== baselineRollId &&
    latestRoll._id !== dismissedRollId;

  const [pendingRollId, setPendingRollId] = useState<Id<"diceRolls"> | null>(
    null
  );
  const [flashResult, setFlashResult] = useState<{
    id: Id<"diceRolls">;
    total: number;
    crit: "nat20" | "nat1" | null;
  } | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRollIdRef = useRef<Id<"diceRolls"> | null>(null);

  const { playYay, playAaw } = useDiceSounds();

  useEffect(() => {
    if (!shouldShowRoll || !latestRoll) return;
    if (startedRollIdRef.current === latestRoll._id) return;
    startedRollIdRef.current = latestRoll._id;
    setPendingRollId(latestRoll._id);
  }, [shouldShowRoll, latestRoll]);

  const handleRollSettled = useCallback(() => {
    if (!latestRoll) return;
    const nat20 = isNatural20(latestRoll);
    const nat1 = isNatural1(latestRoll);
    if (nat20) playYay();
    else if (nat1) playAaw();

    setPendingRollId(null);
    setFlashResult({
      id: latestRoll._id,
      total: latestRoll.total,
      crit: nat20 ? "nat20" : nat1 ? "nat1" : null,
    });
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashResult(null), 2500);
  }, [latestRoll, playYay, playAaw]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const rollingNotation =
    latestRoll && pendingRollId === latestRoll._id
      ? `${latestRoll.count}${latestRoll.diceType}${
          latestRoll.modifier !== 0
            ? `${latestRoll.modifier > 0 ? "+" : ""}${latestRoll.modifier}`
            : ""
        }`
      : null;

  const handleDiceRoll = async (diceType: DiceType, count: number) => {
    try {
      await roll({
        campaignId,
        diceType,
        count,
        modifier: 0,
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
            <>
              <ThreeCanvas
                sceneId={activeScene._id}
                sceneWidth={activeScene.width}
                sceneHeight={activeScene.height}
                backgroundImageUrl={activeScene.backgroundImageUrl}
                selectedAssetId={selectedAssetId}
                onSelectAsset={setSelectedAssetId}
                isGm={isGm}
                resizeMode={resizeMode}
                onAssetMenu={isGm ? setAssetMenu : undefined}
              />
              {isGm && assetMenu && (
                <AssetContextMenu
                  assetId={assetMenu.assetId}
                  screenX={assetMenu.x}
                  screenY={assetMenu.y}
                  resizeMode={resizeMode}
                  onToggleResize={() => setResizeMode((v) => !v)}
                  onLock={() => setSelectedAssetId(null)}
                  onClose={() => setAssetMenu(null)}
                />
              )}
            </>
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
              <DiceRollHistory
                campaignId={campaignId}
                pendingRollId={pendingRollId}
              />
            </div>
          </aside>
        </div>
      </div>

      {/* Rolling / result badge — fixed top-center */}
      {(rollingNotation || flashResult) && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-[110] pointer-events-none"
          aria-live="polite"
        >
          {rollingNotation ? (
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/90 border border-amber-500/60 shadow-lg shadow-black/40 backdrop-blur-sm">
              <div className="w-3 h-3 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-semibold text-amber-300 animate-pulse">
                Rolling {rollingNotation}…
              </span>
            </div>
          ) : flashResult ? (
            <div
              className={`px-4 py-2 rounded-full bg-slate-900/90 shadow-lg shadow-black/40 backdrop-blur-sm border ${
                flashResult.crit === "nat20"
                  ? "border-green-500/70"
                  : flashResult.crit === "nat1"
                  ? "border-red-500/70"
                  : "border-amber-500/60"
              }`}
            >
              <span
                className={`text-sm font-bold ${
                  flashResult.crit === "nat20"
                    ? "text-green-300"
                    : flashResult.crit === "nat1"
                    ? "text-red-300"
                    : "text-amber-300"
                }`}
              >
                {flashResult.crit === "nat20"
                  ? `NATURAL 20!`
                  : flashResult.crit === "nat1"
                  ? `CRITICAL FAIL!`
                  : `Rolled ${flashResult.total}`}
              </span>
            </div>
          ) : null}
        </div>
      )}

      {/* Dice Roll Modal — fixed overlay, fully decoupled from canvas */}
      {shouldShowRoll && latestRoll && (
        <ThreeDiceScene
          key={latestRoll._id}
          diceType={latestRoll.diceType as DiceType}
          results={latestRoll.results}
          onSettled={handleRollSettled}
          onClose={() => setDismissedRollId(latestRoll._id)}
        />
      )}
    </div>
  );
}
