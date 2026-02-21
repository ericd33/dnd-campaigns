"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";
import FeatureRenderer from "../../../../../components/features/FeatureRenderer";

export default function CharacterViewPage() {
  const params = useParams();
  const campaignId = params.id as Id<"campaigns">;
  const characterId = params.charId as Id<"characters">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const character = useQuery(api.characters.get, { id: characterId });
  const featureConfigs = useQuery(api.featureConfigs.list, { campaignId });
  const featureValues = useQuery(api.featureValues.listByCharacter, { characterId });
  const inventoryItems = useQuery(api.inventory.listByCharacter, { characterId });

  if (
    campaign === undefined ||
    character === undefined ||
    featureConfigs === undefined ||
    featureValues === undefined
  ) {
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

  if (campaign === null || campaign.role !== "gm") {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Access Denied</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Only the GM can view all characters.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  if (character === null) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Character Not Found</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          This character does not exist or you do not have access to it.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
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
        href={`/campaigns/${campaignId}/characters`}
        className="text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-6 inline-flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </Link>

      <div className="flex items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">Character Sheet</h1>
        {!character.isAlive && (
          <span className="px-3 py-1 text-sm bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-full">
            Deceased
          </span>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
        <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Player: {character.ownerEmail}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Campaign: {character.campaignName}
          </p>
        </div>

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
                isEditable={false}
                characterId={characterId}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
