"use client";

import { Id } from "../../convex/_generated/dataModel";
import NameFeature from "./NameFeature";
import SurnameFeature from "./SurnameFeature";
import BioFeature from "./BioFeature";
import StatFeature from "./StatFeature";
import PositiveAttributeFeature from "./PositiveAttributeFeature";
import NegativeAttributeFeature from "./NegativeAttributeFeature";
import PictureFeature from "./PictureFeature";
import MiniatureFeature from "./MiniatureFeature";
import InventorySlotFeature from "./InventorySlotFeature";

type FeatureType =
  | "picture"
  | "miniature"
  | "name"
  | "surname"
  | "bio"
  | "positiveAttribute"
  | "negativeAttribute"
  | "stat"
  | "inventorySlot";

interface FeatureConfig {
  _id: Id<"featureConfigs">;
  featureType: FeatureType;
  label: string;
  isRequired: boolean;
  config?: {
    maxLength?: number;
    minValue?: number;
    maxValue?: number;
  };
}

interface FeatureValue {
  _id: Id<"featureValues">;
  featureConfigId: Id<"featureConfigs">;
  textValue?: string;
  numberValue?: number;
  imageStorageId?: Id<"_storage">;
  imageUrl?: string;
}

interface InventoryItem {
  _id: Id<"inventoryItems">;
  objectId: Id<"objects">;
  quantity: number;
  notes?: string;
  objectName: string;
  objectDescription?: string;
  objectImageUrl?: string;
}

interface FeatureRendererProps {
  config: FeatureConfig;
  value?: FeatureValue;
  inventoryItems?: InventoryItem[];
  isEditable: boolean;
  characterId: Id<"characters">;
}

export default function FeatureRenderer({
  config,
  value,
  inventoryItems,
  isEditable,
  characterId,
}: FeatureRendererProps) {
  const commonProps = {
    config,
    value,
    isEditable,
    characterId,
  };

  switch (config.featureType) {
    case "name":
      return <NameFeature {...commonProps} />;
    case "surname":
      return <SurnameFeature {...commonProps} />;
    case "bio":
      return <BioFeature {...commonProps} />;
    case "stat":
      return <StatFeature {...commonProps} />;
    case "positiveAttribute":
      return <PositiveAttributeFeature {...commonProps} />;
    case "negativeAttribute":
      return <NegativeAttributeFeature {...commonProps} />;
    case "picture":
      return <PictureFeature {...commonProps} />;
    case "miniature":
      return <MiniatureFeature {...commonProps} />;
    case "inventorySlot":
      return <InventorySlotFeature {...commonProps} inventoryItems={inventoryItems} />;
    default:
      return (
        <div className="p-4 bg-slate-100 dark:bg-slate-700 rounded-lg">
          <p className="text-slate-500">Unknown feature type: {config.featureType}</p>
        </div>
      );
  }
}
