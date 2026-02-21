"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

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

const FEATURE_TYPES: { type: FeatureType; label: string; description: string }[] = [
  { type: "picture", label: "Picture", description: "Character portrait (large image)" },
  { type: "miniature", label: "Miniature", description: "Small token/avatar image" },
  { type: "name", label: "Name", description: "Character first name" },
  { type: "surname", label: "Surname", description: "Character last name" },
  { type: "bio", label: "Bio", description: "Text area for backstory" },
  { type: "positiveAttribute", label: "Positive Attribute", description: "A strength/positive trait" },
  { type: "negativeAttribute", label: "Negative Attribute", description: "A flaw/negative trait" },
  { type: "stat", label: "Stat", description: "Customizable stat (e.g., DEX, WIS, STR)" },
  { type: "inventorySlot", label: "Inventory Slot", description: "Container for objects/items" },
];

export default function TemplateEditorPage() {
  const params = useParams();
  const campaignId = params.id as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const featureConfigs = useQuery(api.featureConfigs.list, { campaignId });

  const createFeature = useMutation(api.featureConfigs.create);
  const updateFeature = useMutation(api.featureConfigs.update);
  const removeFeature = useMutation(api.featureConfigs.remove);
  const reorderFeatures = useMutation(api.featureConfigs.reorder);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFeature, setEditingFeature] = useState<Id<"featureConfigs"> | null>(null);

  if (campaign === undefined || featureConfigs === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (campaign === null || campaign.role !== "gm") {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Access Denied</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Only the GM can edit the character template.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  const handleMoveUp = async (index: number) => {
    if (index <= 0) return;
    const newOrder = [...featureConfigs.map((f) => f._id)];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    await reorderFeatures({ campaignId, orderedIds: newOrder });
  };

  const handleMoveDown = async (index: number) => {
    if (index >= featureConfigs.length - 1) return;
    const newOrder = [...featureConfigs.map((f) => f._id)];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    await reorderFeatures({ campaignId, orderedIds: newOrder });
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link
        href={`/campaigns/${campaignId}`}
        className="text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-6 inline-flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Campaign
      </Link>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">Character Template</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">{campaign.name}</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + Add Feature
        </button>
      </div>

      {featureConfigs.length === 0 ? (
        <div className="text-center py-12 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            No features defined yet. Add features to create your character template.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="text-amber-600 hover:text-amber-700 font-medium"
          >
            Add your first feature
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {featureConfigs.map((config, index) => (
            <div
              key={config._id}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex items-center gap-4"
            >
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => handleMoveUp(index)}
                  disabled={index === 0}
                  className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                </button>
                <button
                  onClick={() => handleMoveDown(index)}
                  disabled={index === featureConfigs.length - 1}
                  className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{config.label}</span>
                  <span className="text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded">
                    {config.featureType}
                  </span>
                  {config.isRequired && (
                    <span className="text-xs px-2 py-0.5 bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 rounded">
                      Required
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setEditingFeature(config._id)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => removeFeature({ id: config._id })}
                  className="p-2 text-slate-400 hover:text-rose-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Feature Modal */}
      {showAddModal && (
        <AddFeatureModal
          campaignId={campaignId}
          onClose={() => setShowAddModal(false)}
          onCreate={createFeature}
        />
      )}

      {/* Edit Feature Modal */}
      {editingFeature && (
        <EditFeatureModal
          featureId={editingFeature}
          features={featureConfigs}
          onClose={() => setEditingFeature(null)}
          onUpdate={updateFeature}
        />
      )}
    </div>
  );
}

function AddFeatureModal({
  campaignId,
  onClose,
  onCreate,
}: {
  campaignId: Id<"campaigns">;
  onClose: () => void;
  onCreate: (args: {
    campaignId: Id<"campaigns">;
    featureType: FeatureType;
    label: string;
    isRequired: boolean;
    config?: { maxLength?: number; minValue?: number; maxValue?: number };
  }) => Promise<Id<"featureConfigs">>;
}) {
  const [selectedType, setSelectedType] = useState<FeatureType | null>(null);
  const [label, setLabel] = useState("");
  const [isRequired, setIsRequired] = useState(false);
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [maxLength, setMaxLength] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType || !label.trim()) return;

    setIsSubmitting(true);
    try {
      const config: { maxLength?: number; minValue?: number; maxValue?: number } = {};
      if (maxLength) config.maxLength = parseInt(maxLength);
      if (minValue) config.minValue = parseInt(minValue);
      if (maxValue) config.maxValue = parseInt(maxValue);

      await onCreate({
        campaignId,
        featureType: selectedType,
        label: label.trim(),
        isRequired,
        config: Object.keys(config).length > 0 ? config : undefined,
      });
      onClose();
    } catch (error) {
      console.error("Failed to create feature:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-xl p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">Add Feature</h2>

        {!selectedType ? (
          <div className="grid gap-2">
            {FEATURE_TYPES.map((ft) => (
              <button
                key={ft.type}
                onClick={() => {
                  setSelectedType(ft.type);
                  setLabel(ft.label);
                }}
                className="text-left p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
              >
                <p className="font-medium text-slate-800 dark:text-slate-200">{ft.label}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{ft.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => setSelectedType(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="text-sm text-slate-500">
                {FEATURE_TYPES.find((f) => f.type === selectedType)?.label}
              </span>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Label *
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                placeholder="e.g., Strength, Inventory Slot 1"
                required
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isRequired"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="rounded"
              />
              <label htmlFor="isRequired" className="text-sm text-slate-700 dark:text-slate-300">
                Required field
              </label>
            </div>

            {selectedType === "stat" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Min Value
                  </label>
                  <input
                    type="number"
                    value={minValue}
                    onChange={(e) => setMinValue(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Max Value
                  </label>
                  <input
                    type="number"
                    value={maxValue}
                    onChange={(e) => setMaxValue(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                    placeholder="20"
                  />
                </div>
              </div>
            )}

            {(selectedType === "bio" || selectedType === "name" || selectedType === "surname") && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Max Length
                </label>
                <input
                  type="number"
                  value={maxLength}
                  onChange={(e) => setMaxLength(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                  placeholder="500"
                />
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={isSubmitting || !label.trim()}
                className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white py-2 rounded-lg font-medium transition-colors"
              >
                {isSubmitting ? "Adding..." : "Add Feature"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function EditFeatureModal({
  featureId,
  features,
  onClose,
  onUpdate,
}: {
  featureId: Id<"featureConfigs">;
  features: Array<{
    _id: Id<"featureConfigs">;
    label: string;
    isRequired: boolean;
    featureType: FeatureType;
    config?: { maxLength?: number; minValue?: number; maxValue?: number };
  }>;
  onClose: () => void;
  onUpdate: (args: {
    id: Id<"featureConfigs">;
    label?: string;
    isRequired?: boolean;
    config?: { maxLength?: number; minValue?: number; maxValue?: number };
  }) => Promise<null>;
}) {
  const feature = features.find((f) => f._id === featureId);
  const [label, setLabel] = useState(feature?.label ?? "");
  const [isRequired, setIsRequired] = useState(feature?.isRequired ?? false);
  const [minValue, setMinValue] = useState(feature?.config?.minValue?.toString() ?? "");
  const [maxValue, setMaxValue] = useState(feature?.config?.maxValue?.toString() ?? "");
  const [maxLength, setMaxLength] = useState(feature?.config?.maxLength?.toString() ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!feature) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    setIsSubmitting(true);
    try {
      const config: { maxLength?: number; minValue?: number; maxValue?: number } = {};
      if (maxLength) config.maxLength = parseInt(maxLength);
      if (minValue) config.minValue = parseInt(minValue);
      if (maxValue) config.maxValue = parseInt(maxValue);

      await onUpdate({
        id: featureId,
        label: label.trim(),
        isRequired,
        config: Object.keys(config).length > 0 ? config : undefined,
      });
      onClose();
    } catch (error) {
      console.error("Failed to update feature:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-xl p-6 max-w-lg w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">Edit Feature</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Label *
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
              required
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="editIsRequired"
              checked={isRequired}
              onChange={(e) => setIsRequired(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="editIsRequired" className="text-sm text-slate-700 dark:text-slate-300">
              Required field
            </label>
          </div>

          {feature.featureType === "stat" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Min Value
                </label>
                <input
                  type="number"
                  value={minValue}
                  onChange={(e) => setMinValue(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Max Value
                </label>
                <input
                  type="number"
                  value={maxValue}
                  onChange={(e) => setMaxValue(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>
          )}

          {(feature.featureType === "bio" ||
            feature.featureType === "name" ||
            feature.featureType === "surname") && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Max Length
              </label>
              <input
                type="number"
                value={maxLength}
                onChange={(e) => setMaxLength(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isSubmitting || !label.trim()}
              className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white py-2 rounded-lg font-medium transition-colors"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
