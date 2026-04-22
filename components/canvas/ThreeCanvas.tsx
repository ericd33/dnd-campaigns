"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import * as THREE from "three";

interface ThreeCanvasProps {
  sceneId: Id<"scenes">;
  sceneWidth: number;
  sceneHeight: number;
  backgroundImageUrl?: string;
  selectedAssetId: Id<"canvasAssets"> | null;
  onSelectAsset: (id: Id<"canvasAssets"> | null) => void;
  isGm: boolean;
  resizeMode: boolean;
  onAssetMenu?: (
    menu: { assetId: Id<"canvasAssets">; x: number; y: number } | null
  ) => void;
}

export function ThreeCanvas({
  sceneId,
  sceneWidth,
  sceneHeight,
  backgroundImageUrl,
  selectedAssetId,
  onSelectAsset,
  isGm,
  resizeMode,
  onAssetMenu,
}: ThreeCanvasProps) {
  const assets = useQuery(api.canvasAssets.listByScene, { sceneId });
  const cameraRef = useRef<THREE.Camera | null>(null);
  const createCanvasAsset = useMutation(api.canvasAssets.create);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);

  const handleDragOverCanvas = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes("application/json")) {
      setIsDragOverCanvas(true);
    }
  };

  const handleDragLeaveCanvas = () => {
    setIsDragOverCanvas(false);
  };

  const handleDropOnCanvas = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverCanvas(false);

    const data = e.dataTransfer.getData("application/json");
    if (!data || !cameraRef.current || !(cameraRef.current instanceof THREE.OrthographicCamera)) return;

    try {
      const assetData = JSON.parse(data);
      const camera = cameraRef.current;

      // Convert screen coordinates to NDC
      const rect = e.currentTarget.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      // Unproject to world coordinates
      const vector = new THREE.Vector3(ndcX, ndcY, 0);
      vector.unproject(camera);

      createCanvasAsset({
        sceneId,
        gmAssetId: assetData.gmAssetId,
        x: Math.round(vector.x),
        y: Math.round(vector.y),
        width: Math.min(assetData.width, 200),
        height: Math.min(assetData.height, 200),
      });
    } catch (error) {
      console.error("Failed to drop asset on canvas:", error);
    }
  };

  return (
    <div
      className={`w-full h-full select-none transition-colors ${
        isDragOverCanvas ? "bg-amber-950/30" : ""
      }`}
      onDragOver={handleDragOverCanvas}
      onDragLeave={handleDragLeaveCanvas}
      onDrop={handleDropOnCanvas}
      onDragStart={(e) => e.preventDefault()}
    >
      <Canvas
        flat
        orthographic
        camera={{
          position: [sceneWidth / 2, sceneHeight / 2, 100],
          zoom: 1,
          near: 0.1,
          far: 1000,
        }}
        gl={{
          antialias: true,
          alpha: false,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        style={{ background: "#1e1e2e" }}
      >
        <CameraSetup sceneWidth={sceneWidth} sceneHeight={sceneHeight} />
        <CameraExposer cameraRef={cameraRef} />
        <CanvasContent
          sceneId={sceneId}
          sceneWidth={sceneWidth}
          sceneHeight={sceneHeight}
          backgroundImageUrl={backgroundImageUrl}
          assets={assets ?? []}
          selectedAssetId={selectedAssetId}
          onSelectAsset={onSelectAsset}
          isGm={isGm}
          resizeMode={resizeMode}
          onAssetMenu={onAssetMenu}
        />
      </Canvas>
    </div>
  );
}

// Setup camera after Canvas creates it — only once per scene. User-driven
// zoom/pan (wheel, shift+drag) must not be clobbered by unrelated re-renders
// or viewport measurements.
function CameraSetup({ sceneWidth, sceneHeight }: { sceneWidth: number; sceneHeight: number }) {
  const { camera, size } = useThree();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    if (!(camera instanceof THREE.OrthographicCamera)) return;
    if (size.width === 0 || size.height === 0) return;

    const sceneAspect = sceneWidth / sceneHeight;
    const viewportAspect = size.width / size.height;

    const zoom =
      viewportAspect > sceneAspect
        ? size.height / sceneHeight
        : size.width / sceneWidth;

    camera.position.set(sceneWidth / 2, sceneHeight / 2, 100);
    camera.up.set(0, 1, 0);
    camera.lookAt(sceneWidth / 2, sceneHeight / 2, 0);
    camera.zoom = zoom * 0.9;
    camera.updateProjectionMatrix();
    initializedRef.current = true;
  }, [camera, sceneWidth, sceneHeight, size]);

  return null;
}

// Expose camera to parent via ref for drag-drop coordination
interface CameraExposerProps {
  cameraRef: React.MutableRefObject<THREE.Camera | null>;
}

function CameraExposer({ cameraRef }: CameraExposerProps) {
  const { camera } = useThree();

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera, cameraRef]);

  return null;
}

interface Asset {
  _id: Id<"canvasAssets">;
  _creationTime: number;
  sceneId: Id<"scenes">;
  gmAssetId: Id<"gmAssets">;
  imageUrl?: string;
  assetName: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  isLocked: boolean;
  isVisible: boolean;
  characterId?: Id<"characters">;
  canMove: boolean;
}

interface CanvasContentProps {
  sceneId: Id<"scenes">;
  sceneWidth: number;
  sceneHeight: number;
  backgroundImageUrl?: string;
  assets: Asset[];
  selectedAssetId: Id<"canvasAssets"> | null;
  onSelectAsset: (id: Id<"canvasAssets"> | null) => void;
  isGm: boolean;
  resizeMode: boolean;
  onAssetMenu?: (
    menu: { assetId: Id<"canvasAssets">; x: number; y: number } | null
  ) => void;
}

type ResizeHandle = "tl" | "tr" | "bl" | "br";

interface ResizeState {
  assetId: Id<"canvasAssets">;
  handle: ResizeHandle;
  origX: number;
  origY: number;
  origWidth: number;
  origHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const HANDLE_WORLD_SIZE = 16;
const HANDLE_HIT_RADIUS = 12;
const MIN_ASSET_SIZE = 20;

function CanvasContent({
  sceneId,
  sceneWidth,
  sceneHeight,
  backgroundImageUrl,
  assets,
  selectedAssetId,
  onSelectAsset,
  isGm,
  resizeMode,
  onAssetMenu,
}: CanvasContentProps) {
  const { camera, gl } = useThree();
  const [isDragging, setIsDragging] = useState(false);
  const [draggedAssetId, setDraggedAssetId] = useState<Id<"canvasAssets"> | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const [resizeState, setResizeState] = useState<ResizeState | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const lastStreamedAtRef = useRef(0);
  const toggleLock = useMutation(api.canvasAssets.toggleLock);
  const lastClickRef = useRef<{ assetId: Id<"canvasAssets">; t: number } | null>(
    null
  );
  const pendingClickRef = useRef<{
    assetId: Id<"canvasAssets">;
    screenX: number;
    screenY: number;
  } | null>(null);

  const updateTransform = useMutation(
    api.canvasAssets.updateTransform
  ).withOptimisticUpdate((localStore, args) => {
    const existing = localStore.getQuery(api.canvasAssets.listByScene, {
      sceneId,
    });
    if (!existing) return;
    localStore.setQuery(
      api.canvasAssets.listByScene,
      { sceneId },
      existing.map((a) =>
        a._id === args.id
          ? {
              ...a,
              x: args.x ?? a.x,
              y: args.y ?? a.y,
              width: args.width ?? a.width,
              height: args.height ?? a.height,
              rotation: args.rotation ?? a.rotation,
            }
          : a
      )
    );
  });

  // Handle zoom with scroll wheel
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (camera instanceof THREE.OrthographicCamera) {
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        camera.zoom = Math.max(0.1, Math.min(10, camera.zoom * zoomFactor));
        camera.updateProjectionMatrix();
      }
    };

    const canvas = gl.domElement;
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [camera, gl]);

  // Handle mouse move at canvas level for reliable drag tracking
  useEffect(() => {
    const canvas = gl.domElement;

    const onMouseMove = (e: MouseEvent) => {
      if (isPanning && camera instanceof THREE.OrthographicCamera) {
        const dx = (e.clientX - panStart.x) / camera.zoom;
        const dy = (e.clientY - panStart.y) / camera.zoom;
        camera.position.x -= dx;
        camera.position.y += dy;
        setPanStart({ x: e.clientX, y: e.clientY });
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const vector = new THREE.Vector3(ndcX, ndcY, 0);
      vector.unproject(camera);

      if (resizeState) {
        const { origX, origY, origWidth, origHeight, handle } = resizeState;
        const right = origX + origWidth;
        const top = origY + origHeight;
        let newX = origX;
        let newY = origY;
        let newW = origWidth;
        let newH = origHeight;

        if (handle === "tl") {
          newX = Math.min(vector.x, right - MIN_ASSET_SIZE);
          newW = right - newX;
          newH = Math.max(MIN_ASSET_SIZE, vector.y - origY);
        } else if (handle === "tr") {
          newW = Math.max(MIN_ASSET_SIZE, vector.x - origX);
          newH = Math.max(MIN_ASSET_SIZE, vector.y - origY);
        } else if (handle === "bl") {
          newX = Math.min(vector.x, right - MIN_ASSET_SIZE);
          newW = right - newX;
          newY = Math.min(vector.y, top - MIN_ASSET_SIZE);
          newH = top - newY;
        } else {
          newW = Math.max(MIN_ASSET_SIZE, vector.x - origX);
          newY = Math.min(vector.y, top - MIN_ASSET_SIZE);
          newH = top - newY;
        }

        setResizeState({
          ...resizeState,
          x: newX,
          y: newY,
          width: newW,
          height: newH,
        });

        const now = performance.now();
        if (now - lastStreamedAtRef.current >= 50) {
          lastStreamedAtRef.current = now;
          updateTransform({
            id: resizeState.assetId,
            x: Math.round(newX),
            y: Math.round(newY),
            width: Math.round(newW),
            height: Math.round(newH),
          }).catch((err) => console.error("resize stream failed:", err));
        }
        return;
      }

      if (!isDragging || !draggedAssetId) return;

      const newX = vector.x - dragOffset.x;
      const newY = vector.y - dragOffset.y;

      setDragPosition({ x: newX, y: newY });

      // Stream intermediate positions to Convex so remote users see the motion.
      const now = performance.now();
      if (now - lastStreamedAtRef.current >= 50) {
        lastStreamedAtRef.current = now;
        updateTransform({
          id: draggedAssetId,
          x: Math.round(newX),
          y: Math.round(newY),
        }).catch((err) => console.error("drag stream failed:", err));
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (resizeState) {
        updateTransform({
          id: resizeState.assetId,
          x: Math.round(resizeState.x),
          y: Math.round(resizeState.y),
          width: Math.round(resizeState.width),
          height: Math.round(resizeState.height),
        }).catch((err) => console.error("resize commit failed:", err));
        lastStreamedAtRef.current = 0;
        setResizeState(null);
      }
      if (isDragging && draggedAssetId && dragPosition) {
        updateTransform({
          id: draggedAssetId,
          x: Math.round(dragPosition.x),
          y: Math.round(dragPosition.y),
        }).catch((err) => console.error("drag commit failed:", err));
        lastStreamedAtRef.current = 0;
      }

      // If the mousedown registered a candidate click on an asset and the
      // pointer didn't travel far, treat it as a click and open the menu.
      const pending = pendingClickRef.current;
      if (pending && onAssetMenu) {
        const dx = e.clientX - pending.screenX;
        const dy = e.clientY - pending.screenY;
        if (Math.hypot(dx, dy) < 4) {
          onAssetMenu({
            assetId: pending.assetId,
            x: e.clientX,
            y: e.clientY,
          });
        }
      }
      pendingClickRef.current = null;

      setIsDragging(false);
      setDraggedAssetId(null);
      setDragPosition(null);
      setIsPanning(false);
    };

    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("mouseleave", onMouseUp);

    return () => {
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseUp);
    };
  }, [camera, gl, isPanning, isDragging, draggedAssetId, dragOffset, dragPosition, panStart, updateTransform, resizeState, onAssetMenu]);

  // Convert screen coordinates to world coordinates
  const screenToWorld = useCallback(
    (screenX: number, screenY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndcX = ((screenX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((screenY - rect.top) / rect.height) * 2 + 1;

      const vector = new THREE.Vector3(ndcX, ndcY, 0);
      vector.unproject(camera);

      console.log("[screenToWorld] screen:", screenX, screenY, "ndc:", ndcX.toFixed(3), ndcY.toFixed(3), "world:", vector.x.toFixed(1), vector.y.toFixed(1));

      return { x: vector.x, y: vector.y };
    },
    [camera, gl]
  );

  // Handle mouse down for panning and dragging. Uses a native DOM event so
  // we get exactly one call per physical click — R3F's onPointerDown can fire
  // multiple times when the pointer intersects multiple meshes, which would
  // make the double-click-to-unlock check trigger on a single click.
  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      console.log("[MouseDown] clientX:", e.clientX, "clientY:", e.clientY, "button:", e.button);

      if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
        // Middle click or shift+left click for panning
        setIsPanning(true);
        setPanStart({ x: e.clientX, y: e.clientY });
        return;
      }

      const worldPos = screenToWorld(e.clientX, e.clientY);
      console.log("[MouseDown] worldPos:", worldPos.x.toFixed(1), worldPos.y.toFixed(1));

      // Resize mode: check handle hits on the currently selected asset first.
      if (resizeMode && isGm && selectedAssetId) {
        const selected = assets.find((a) => a._id === selectedAssetId);
        if (selected && !selected.isLocked) {
          const corners: { handle: ResizeHandle; x: number; y: number }[] = [
            { handle: "bl", x: selected.x, y: selected.y },
            { handle: "br", x: selected.x + selected.width, y: selected.y },
            { handle: "tl", x: selected.x, y: selected.y + selected.height },
            { handle: "tr", x: selected.x + selected.width, y: selected.y + selected.height },
          ];
          const hit = corners.find(
            (c) =>
              Math.abs(worldPos.x - c.x) <= HANDLE_HIT_RADIUS &&
              Math.abs(worldPos.y - c.y) <= HANDLE_HIT_RADIUS
          );
          if (hit) {
            setResizeState({
              assetId: selected._id,
              handle: hit.handle,
              origX: selected.x,
              origY: selected.y,
              origWidth: selected.width,
              origHeight: selected.height,
              x: selected.x,
              y: selected.y,
              width: selected.width,
              height: selected.height,
            });
            return;
          }
        }
      }

      // Check if clicking on an asset
      for (let i = assets.length - 1; i >= 0; i--) {
        const asset = assets[i];
        console.log("[MouseDown] Checking asset:", asset.assetName, "bounds:", asset.x, asset.y, asset.x + asset.width, asset.y + asset.height);
        if (
          worldPos.x >= asset.x &&
          worldPos.x <= asset.x + asset.width &&
          worldPos.y >= asset.y &&
          worldPos.y <= asset.y + asset.height
        ) {
          console.log("[MouseDown] HIT asset:", asset.assetName, "canMove:", asset.canMove);

          // Locked assets are non-interactive on single-click. A GM can
          // double-click to unlock them.
          if (asset.isLocked) {
            if (isGm) {
              const now = performance.now();
              const last = lastClickRef.current;
              if (last && last.assetId === asset._id && now - last.t < 250) {
                toggleLock({ id: asset._id }).catch((err) =>
                  console.error("unlock failed:", err)
                );
                lastClickRef.current = null;
                return;
              }
              lastClickRef.current = { assetId: asset._id, t: now };
            }
            return;
          }

          // Fresh mousedown on an unlocked asset closes any open menu; the
          // menu re-opens on mouseup if the pointer didn't drift.
          onAssetMenu?.(null);
          onSelectAsset(asset._id);
          lastClickRef.current = null;

          // Only GMs see the asset action menu (actions are GM-only).
          if (isGm) {
            pendingClickRef.current = {
              assetId: asset._id,
              screenX: e.clientX,
              screenY: e.clientY,
            };
          }

          // Resize handles are hit-tested before the asset body (above), so
          // clicking the body while in resize mode still starts a drag.
          if (asset.canMove) {
            const offset = {
              x: worldPos.x - asset.x,
              y: worldPos.y - asset.y,
            };
            console.log("[MouseDown] Starting drag, offset:", offset.x.toFixed(1), offset.y.toFixed(1));
            setIsDragging(true);
            setDraggedAssetId(asset._id);
            setDragOffset(offset);
            setDragPosition({ x: asset.x, y: asset.y });
          }
          return;
        }
      }

      // Clicked on empty space
      onSelectAsset(null);
      onAssetMenu?.(null);
      lastClickRef.current = null;
      pendingClickRef.current = null;
    },
    [assets, screenToWorld, onSelectAsset, resizeMode, isGm, selectedAssetId, onAssetMenu, toggleLock]
  );

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("mousedown", handleMouseDown);
    return () => canvas.removeEventListener("mousedown", handleMouseDown);
  }, [gl, handleMouseDown]);

  return (
    <group>
      {/* Background */}
      <Background
        width={sceneWidth}
        height={sceneHeight}
        imageUrl={backgroundImageUrl}
      />

      {/* Grid overlay */}
      <GridOverlay width={sceneWidth} height={sceneHeight} />

      {/* Assets */}
      {assets.map((asset) => {
        const previewRect =
          resizeState && resizeState.assetId === asset._id
            ? {
                x: resizeState.x,
                y: resizeState.y,
                width: resizeState.width,
                height: resizeState.height,
              }
            : draggedAssetId === asset._id && dragPosition
              ? {
                  x: dragPosition.x,
                  y: dragPosition.y,
                  width: asset.width,
                  height: asset.height,
                }
              : null;
        return (
          <AssetSprite
            key={asset._id}
            asset={asset}
            isSelected={selectedAssetId === asset._id}
            isGm={isGm}
            previewRect={previewRect}
            showResizeHandles={
              isGm && resizeMode && selectedAssetId === asset._id && !asset.isLocked
            }
          />
        );
      })}
    </group>
  );
}

interface BackgroundProps {
  width: number;
  height: number;
  imageUrl?: string;
}

function Background({ width, height, imageUrl }: BackgroundProps) {
  const texture = useTextureLoader(imageUrl);

  return (
    <mesh position={[width / 2, height / 2, -1]}>
      <planeGeometry args={[width, height]} />
      {texture ? (
        <meshBasicMaterial map={texture} />
      ) : (
        <meshBasicMaterial color="#2a2a3a" />
      )}
    </mesh>
  );
}

interface GridOverlayProps {
  width: number;
  height: number;
  cellSize?: number;
}

function GridOverlay({ width, height, cellSize = 50 }: GridOverlayProps) {
  const gridRef = useRef<THREE.LineSegments>(null);

  useEffect(() => {
    if (!gridRef.current) return;

    const positions: number[] = [];

    // Vertical lines
    for (let x = 0; x <= width; x += cellSize) {
      positions.push(x, 0, 0);
      positions.push(x, height, 0);
    }

    // Horizontal lines
    for (let y = 0; y <= height; y += cellSize) {
      positions.push(0, y, 0);
      positions.push(width, y, 0);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    gridRef.current.geometry = geometry;
  }, [width, height, cellSize]);

  return (
    <lineSegments ref={gridRef} position={[0, 0, 0.1]}>
      <bufferGeometry />
      <lineBasicMaterial color="#3a3a4a" opacity={0.5} transparent />
    </lineSegments>
  );
}

interface AssetSpriteProps {
  asset: Asset;
  isSelected: boolean;
  isGm: boolean;
  previewRect: { x: number; y: number; width: number; height: number } | null;
  showResizeHandles: boolean;
}

function AssetSprite({
  asset,
  isSelected,
  isGm,
  previewRect,
  showResizeHandles,
}: AssetSpriteProps) {
  const texture = useTextureLoader(asset.imageUrl);

  // Debug logging
  useEffect(() => {
    console.log("[AssetSprite] Asset:", asset.assetName, "imageUrl:", asset.imageUrl, "texture:", texture ? "loaded" : "null");
  }, [asset.assetName, asset.imageUrl, texture]);

  const opacity = asset.isVisible ? 1 : 0.3;
  const zPos = asset.zIndex * 0.01;

  const x = previewRect ? previewRect.x : asset.x;
  const y = previewRect ? previewRect.y : asset.y;
  const width = previewRect ? previewRect.width : asset.width;
  const height = previewRect ? previewRect.height : asset.height;

  return (
    <group
      position={[
        x + width / 2,
        y + height / 2,
        zPos,
      ]}
      rotation={[0, 0, (asset.rotation * Math.PI) / 180]}
    >
      {/* Asset image */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          key={texture ? asset.imageUrl : "no-texture"}
          map={texture}
          color={texture ? "#ffffff" : "#4a4a5a"}
          transparent
          opacity={opacity}
          toneMapped={false}
        />
      </mesh>

      {/* Selection outline */}
      {isSelected && (
        <SelectionOutline width={width} height={height} />
      )}

      {/* Resize anchor handles */}
      {showResizeHandles && (
        <ResizeHandles width={width} height={height} />
      )}

      {/* Lock indicator */}
      {asset.isLocked && isGm && (
        <sprite position={[width / 2 - 10, height / 2 - 10, 0.02]} scale={[16, 16, 1]}>
          <spriteMaterial color="#ef4444" opacity={0.8} transparent />
        </sprite>
      )}

      {/* Hidden indicator (GM only) */}
      {!asset.isVisible && isGm && (
        <sprite position={[-width / 2 + 10, height / 2 - 10, 0.02]} scale={[16, 16, 1]}>
          <spriteMaterial color="#8b5cf6" opacity={0.8} transparent />
        </sprite>
      )}
    </group>
  );
}

interface ResizeHandlesProps {
  width: number;
  height: number;
}

function ResizeHandles({ width, height }: ResizeHandlesProps) {
  const hw = width / 2;
  const hh = height / 2;
  const positions: [number, number][] = [
    [-hw, -hh], // BL
    [hw, -hh], // BR
    [-hw, hh], // TL
    [hw, hh], // TR
  ];
  return (
    <>
      {positions.map(([px, py], i) => (
        <mesh key={i} position={[px, py, 0.03]}>
          <planeGeometry args={[HANDLE_WORLD_SIZE, HANDLE_WORLD_SIZE]} />
          <meshBasicMaterial color="#f59e0b" toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

// Selection outline component
interface SelectionOutlineProps {
  width: number;
  height: number;
}

function SelectionOutline({ width, height }: SelectionOutlineProps) {
  const lineRef = useRef<THREE.Line>(null);

  useEffect(() => {
    if (!lineRef.current) return;

    const points = [
      new THREE.Vector3(-width / 2, -height / 2, 0),
      new THREE.Vector3(width / 2, -height / 2, 0),
      new THREE.Vector3(width / 2, height / 2, 0),
      new THREE.Vector3(-width / 2, height / 2, 0),
      new THREE.Vector3(-width / 2, -height / 2, 0),
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    lineRef.current.geometry = geometry;
  }, [width, height]);

  return (
    // @ts-ignore - R3F line typing issue
    <line ref={lineRef} position={[0, 0, 0.01]}>
      <bufferGeometry />
      <lineBasicMaterial color="#f59e0b" linewidth={2} />
    </line>
  );
}

// Custom hook for loading textures
function useTextureLoader(url?: string): THREE.Texture | null {
  const [textureState, setTextureState] = useState<{
    url: string | undefined;
    texture: THREE.Texture | null;
  }>({ url: undefined, texture: null });

  useEffect(() => {
    // Skip if URL hasn't changed
    if (url === textureState.url) return;

    // Dispose old texture
    if (textureState.texture) {
      textureState.texture.dispose();
    }

    // If no URL, clear the texture
    if (!url) {
      console.log("[TextureLoader] No URL provided");
      setTextureState({ url: undefined, texture: null });
      return;
    }

    console.log("[TextureLoader] Loading texture:", url);

    // Load new texture
    let cancelled = false;
    const loader = new THREE.TextureLoader();

    loader.load(
      url,
      (loadedTexture) => {
        if (cancelled) {
          loadedTexture.dispose();
          return;
        }
        console.log("[TextureLoader] Texture loaded successfully:", url);
        console.log("[TextureLoader] Texture image:", loadedTexture.image?.width, "x", loadedTexture.image?.height);
        loadedTexture.minFilter = THREE.LinearFilter;
        loadedTexture.magFilter = THREE.LinearFilter;
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.needsUpdate = true;
        setTextureState({ url, texture: loadedTexture });
      },
      (progress) => {
        console.log("[TextureLoader] Loading progress:", progress);
      },
      (error) => {
        console.error("[TextureLoader] Error loading texture:", url, error);
        if (!cancelled) {
          setTextureState({ url, texture: null });
        }
      }
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (textureState.texture) {
        textureState.texture.dispose();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return textureState.texture;
}
