"use client";

import dynamic from "next/dynamic";

const DiceBoxScene = dynamic(
  () => import("@/components/dice2-prototype/DiceBoxScene"),
  { ssr: false },
);

export default function Dice2Page() {
  return (
    <div className="h-screen w-screen bg-black">
      <DiceBoxScene />
    </div>
  );
}
