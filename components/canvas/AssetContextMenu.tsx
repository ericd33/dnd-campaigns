"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface AssetContextMenuProps {
  assetId: Id<"canvasAssets">;
  screenX: number;
  screenY: number;
  resizeMode: boolean;
  onToggleResize: () => void;
  onLock: () => void;
  onClose: () => void;
}

export function AssetContextMenu({
  assetId,
  screenX,
  screenY,
  resizeMode,
  onToggleResize,
  onLock,
  onClose,
}: AssetContextMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const moveLayerUp = useMutation(api.canvasAssets.moveLayerUp);
  const moveLayerDown = useMutation(api.canvasAssets.moveLayerDown);
  const toggleLock = useMutation(api.canvasAssets.toggleLock);

  // Close on outside click. Attach on the next tick so the click that opens
  // the menu doesn't immediately dismiss it.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const onDocMouseDown = (e: MouseEvent) => {
        if (
          rootRef.current &&
          !rootRef.current.contains(e.target as Node)
        ) {
          onClose();
        }
      };
      document.addEventListener("mousedown", onDocMouseDown);
      cleanup = () => document.removeEventListener("mousedown", onDocMouseDown);
    }, 0);
    let cleanup: (() => void) | null = null;
    return () => {
      window.clearTimeout(id);
      cleanup?.();
    };
  }, [onClose]);

  const handle = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (err) {
      console.error("context menu action failed:", err);
    } finally {
      onClose();
    }
  };

  return (
    <div
      ref={rootRef}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        left: screenX + 8,
        top: screenY + 8,
        zIndex: 60,
      }}
      className="flex gap-1 rounded-md border border-slate-600 bg-slate-800/95 p-1 shadow-lg backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={() => handle(() => moveLayerDown({ id: assetId }))}
        className="p-1.5 rounded text-slate-200 hover:bg-slate-700"
        title="Move down one layer"
        aria-label="Move down one layer"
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
            d="M19 14l-7 7m0 0l-7-7m7 7V3"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => handle(() => moveLayerUp({ id: assetId }))}
        className="p-1.5 rounded text-slate-200 hover:bg-slate-700"
        title="Move up one layer"
        aria-label="Move up one layer"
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
            d="M5 10l7-7m0 0l7 7m-7-7v18"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => {
          onToggleResize();
          onClose();
        }}
        className={`p-1.5 rounded ${
          resizeMode
            ? "bg-amber-500 text-slate-900 hover:bg-amber-400"
            : "text-slate-200 hover:bg-slate-700"
        }`}
        title={resizeMode ? "Disable resize handles" : "Enable resize handles"}
        aria-label="Toggle resize handles"
        aria-pressed={resizeMode}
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
            d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() =>
          handle(async () => {
            await toggleLock({ id: assetId });
            onLock();
          })
        }
        className="p-1.5 rounded text-slate-200 hover:bg-slate-700"
        title="Lock asset (double-click asset to unlock)"
        aria-label="Lock asset"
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
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
      </button>
    </div>
  );
}
