"use client";

import dynamic from "next/dynamic";

const DiceScene = dynamic(
  () => import("@/components/dice-prototype/DiceScene"),
  { ssr: false },
);

export default function DicePage() {
  return (
    <div className="h-screen w-screen bg-black">
      <DiceScene />
    </div>
  );
}
