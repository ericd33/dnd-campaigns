import { Suspense, useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import D20 from "./D20";
import Table from "./Table";
import DiceUI from "./DiceUI";

export default function DiceScene() {
  const [rollKey, setRollKey] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  const handleRoll = useCallback(() => {
    setRolling(true);
    setResult(null);
    setRollKey((k) => k + 1);
  }, []);

  const handleResult = useCallback((value: number) => {
    setResult(value);
  }, []);

  const handleSettled = useCallback(() => {
    setRolling(false);
  }, []);

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        camera={{ position: [0, 12, 5], fov: 45 }}
      >
        {/* OrbitControls aims the camera at the table center */}
        <OrbitControls
          target={[0, 0, 0]}
          enablePan={false}
          maxPolarAngle={Math.PI / 2.2}
          minDistance={8}
          maxDistance={20}
        />

        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[5, 10, 5]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <pointLight position={[-4, 5, -4]} intensity={0.8} color="#f5a623" />
        <spotLight
          position={[0, 15, 0]}
          angle={0.4}
          penumbra={0.5}
          intensity={0.6}
          castShadow
        />
        <pointLight position={[3, 2, -5]} intensity={0.3} color="#8ab4f8" />

        {/* Physics (Suspense required — rapier loads WASM async) */}
        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]}>
            <Table />
            {rollKey > 0 && (
              <Suspense fallback={null}>
                <D20
                  key={rollKey}
                  onResult={handleResult}
                  onSettled={handleSettled}
                />
              </Suspense>
            )}
          </Physics>
        </Suspense>
      </Canvas>

      <DiceUI result={result} rolling={rolling} onRoll={handleRoll} />
    </div>
  );
}
