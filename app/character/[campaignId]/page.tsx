"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import FeatureRenderer from "../../../components/features/FeatureRenderer";

export default function PlayerCharacterPage() {
  const params = useParams();
  const campaignId = params.campaignId as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const character = useQuery(api.characters.getActiveForCampaign, { campaignId });
  const featureConfigs = useQuery(api.featureConfigs.list, { campaignId });

  const createCharacter = useMutation(api.characters.create);

  const [isCreating, setIsCreating] = useState(false);

  if (campaign === undefined || featureConfigs === undefined || character === undefined) {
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

  if (campaign === null) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Campaign Not Found</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          This campaign does not exist or you do not have access to it.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  // If no character exists, show create option
  if (character === null) {
    const handleCreate = async () => {
      setIsCreating(true);
      try {
        await createCharacter({ campaignId });
      } catch (error) {
        console.error("Failed to create character:", error);
        setIsCreating(false);
      }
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

        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            Create Your Character
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            You do not have a character in {campaign.name} yet.
          </p>
          {featureConfigs.length > 0 ? (
            <button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
            >
              {isCreating ? "Creating..." : "Create Character"}
            </button>
          ) : (
            <p className="text-slate-500">The GM has not set up the character template yet.</p>
          )}
        </div>
      </div>
    );
  }

  return <CharacterSheet campaignId={campaignId} characterId={character._id} campaign={campaign} />;
}

function CharacterSheet({
  campaignId,
  characterId,
  campaign,
}: {
  campaignId: Id<"campaigns">;
  characterId: Id<"characters">;
  campaign: { name: string; role: "gm" | "player" };
}) {
  const featureConfigs = useQuery(api.featureConfigs.list, { campaignId });
  const featureValues = useQuery(api.featureValues.listByCharacter, { characterId });
  const inventoryItems = useQuery(api.inventory.listByCharacter, { characterId });

  if (featureConfigs === undefined || featureValues === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading character...</p>
        </div>
      </div>
    );
  }

  // Create a map of feature config ID to feature value
  const valueMap = new Map(featureValues.map((v) => [v.featureConfigId, v]));

  // Create a map of feature value ID to inventory items
  const inventoryMap = new Map<string, typeof inventoryItems>();
  if (inventoryItems) {
    for (const item of inventoryItems) {
      const existing = inventoryMap.get(item.featureValueId) ?? [];
      existing.push(item);
      inventoryMap.set(item.featureValueId, existing);
    }
  }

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

      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">My Character</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">{campaign.name}</p>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
        <div className="space-y-6">
          {featureConfigs.map((config) => {
            const value = valueMap.get(config._id);
            const items = value ? inventoryMap.get(value._id) : undefined;

            return (
              <FeatureRenderer
                key={config._id}
                config={config}
                value={value}
                inventoryItems={items}
                isEditable={true}
                characterId={characterId}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
