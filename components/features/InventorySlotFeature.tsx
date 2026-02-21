"use client";

import { Id } from "../../convex/_generated/dataModel";

interface InventoryItem {
  _id: Id<"inventoryItems">;
  objectId: Id<"objects">;
  quantity: number;
  notes?: string;
  objectName: string;
  objectDescription?: string;
  objectImageUrl?: string;
}

interface InventorySlotFeatureProps {
  config: {
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
  };
  value?: {
    _id: Id<"featureValues">;
  };
  inventoryItems?: InventoryItem[];
  isEditable: boolean;
  characterId: Id<"characters">;
}

export default function InventorySlotFeature({
  config,
  value: _value,
  inventoryItems,
  isEditable,
}: InventorySlotFeatureProps) {
  const items = inventoryItems ?? [];

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
      <label className="block text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
        {config.label}
        {config.isRequired && <span className="text-amber-600 ml-1">*</span>}
      </label>

      {items.length === 0 ? (
        <p className="text-amber-600/60 dark:text-amber-400/60 text-sm italic">
          {isEditable ? "No items in this slot. Ask your GM to add items." : "Empty slot"}
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex items-center gap-3 bg-white dark:bg-amber-900/30 rounded-lg p-3"
            >
              {item.objectImageUrl ? (
                <img
                  src={item.objectImageUrl}
                  alt={item.objectName}
                  className="w-10 h-10 object-cover rounded"
                />
              ) : (
                <div className="w-10 h-10 bg-amber-200 dark:bg-amber-800 rounded flex items-center justify-center">
                  <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-amber-800 dark:text-amber-200">
                    {item.objectName}
                  </span>
                  {item.quantity > 1 && (
                    <span className="text-xs bg-amber-200 dark:bg-amber-800 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded">
                      x{item.quantity}
                    </span>
                  )}
                </div>
                {item.objectDescription && (
                  <p className="text-xs text-amber-600/80 dark:text-amber-400/80 truncate">
                    {item.objectDescription}
                  </p>
                )}
                {item.notes && (
                  <p className="text-xs text-amber-500 dark:text-amber-500 italic mt-1">
                    Note: {item.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
