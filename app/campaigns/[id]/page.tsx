"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

export default function CampaignPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const members = useQuery(api.memberships.listByCampaign, { campaignId });
  const featureConfigs = useQuery(api.featureConfigs.list, { campaignId });
  const characters = useQuery(api.characters.listByCampaign, { campaignId });
  const activeCharacter = useQuery(api.characters.getActiveForCampaign, { campaignId });

  const createCharacter = useMutation(api.characters.create);

  const [isCreatingCharacter, setIsCreatingCharacter] = useState(false);

  if (campaign === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading campaign...</p>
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

  const isGm = campaign.role === "gm";

  const handleCreateCharacter = async () => {
    setIsCreatingCharacter(true);
    try {
      await createCharacter({ campaignId });
      router.push(`/character/${campaignId}`);
    } catch (error) {
      console.error("Failed to create character:", error);
      setIsCreatingCharacter(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link
        href="/campaigns"
        className="text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-6 inline-flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Campaigns
      </Link>

      <div className="flex justify-between items-start mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">{campaign.name}</h1>
            <span
              className={`px-2 py-1 text-xs font-medium rounded ${
                isGm
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                  : "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
              }`}
            >
              {isGm ? "GM" : "Player"}
            </span>
          </div>
          {campaign.description && (
            <p className="text-slate-600 dark:text-slate-400">{campaign.description}</p>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">
            {campaign.memberCount} player{campaign.memberCount !== 1 ? "s" : ""}
          </p>
        </div>

        {isGm && (
          <Link
            href={`/campaigns/${campaignId}/template`}
            className="bg-slate-700 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Edit Template
          </Link>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Character Section */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
            {isGm ? "Characters" : "My Character"}
          </h2>

          {isGm ? (
            // GM View - All characters
            <div>
              {characters && characters.length > 0 ? (
                <div className="space-y-3">
                  {characters.filter(c => c.isAlive).map((character) => (
                    <Link
                      key={character._id}
                      href={`/campaigns/${campaignId}/characters/${character._id}`}
                      className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
                    >
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {character.ownerEmail}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Created {new Date(character.createdAt).toLocaleDateString()}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">No active characters yet.</p>
              )}
              <Link
                href={`/campaigns/${campaignId}/characters`}
                className="mt-4 inline-block text-amber-600 hover:text-amber-700 font-medium text-sm"
              >
                View all characters →
              </Link>
            </div>
          ) : (
            // Player View - Own character
            <div>
              {activeCharacter ? (
                <Link
                  href={`/character/${campaignId}`}
                  className="block p-4 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-200">View Character Sheet</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Created {new Date(activeCharacter.createdAt).toLocaleDateString()}
                  </p>
                </Link>
              ) : (
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-4">
                    You do not have a character in this campaign yet.
                  </p>
                  {featureConfigs && featureConfigs.length > 0 ? (
                    <button
                      onClick={handleCreateCharacter}
                      disabled={isCreatingCharacter}
                      className="bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
                    >
                      {isCreatingCharacter ? "Creating..." : "Create Character"}
                    </button>
                  ) : (
                    <p className="text-sm text-slate-400">
                      The GM has not set up the character template yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Template Section (GM Only) */}
        {isGm && (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
              Character Template
            </h2>
            {featureConfigs && featureConfigs.length > 0 ? (
              <div>
                <ul className="space-y-2 mb-4">
                  {featureConfigs.slice(0, 5).map((config) => (
                    <li key={config._id} className="text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-medium">{config.label}</span>
                      <span className="text-slate-400 dark:text-slate-500"> ({config.featureType})</span>
                    </li>
                  ))}
                  {featureConfigs.length > 5 && (
                    <li className="text-sm text-slate-500">
                      ...and {featureConfigs.length - 5} more
                    </li>
                  )}
                </ul>
                <Link
                  href={`/campaigns/${campaignId}/template`}
                  className="text-amber-600 hover:text-amber-700 font-medium text-sm"
                >
                  Edit template →
                </Link>
              </div>
            ) : (
              <div>
                <p className="text-slate-500 dark:text-slate-400 mb-4">
                  No features defined yet. Create a character template for your players.
                </p>
                <Link
                  href={`/campaigns/${campaignId}/template`}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors inline-block"
                >
                  Set Up Template
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Members Section (GM Only) */}
        {isGm && (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
              Players
            </h2>
            {members && members.length > 0 ? (
              <div className="space-y-3 mb-4">
                {members.map((member) => (
                  <div
                    key={member._id}
                    className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {member.email}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {member.hasActiveCharacter ? "Has character" : "No character"}
                      </p>
                    </div>
                    {!member.hasActiveCharacter && !member.canCreateCharacter && (
                      <span className="text-xs text-slate-400">Cannot create</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 dark:text-slate-400 mb-4">No players have joined yet.</p>
            )}
            <Link
              href={`/campaigns/${campaignId}/invite`}
              className="text-amber-600 hover:text-amber-700 font-medium text-sm"
            >
              Invite players →
            </Link>
          </div>
        )}

        {/* Quick Links */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Quick Links
          </h2>
          <div className="space-y-2">
            <Link
              href={`/campaigns/${campaignId}/canvas`}
              className="block p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors text-amber-800 dark:text-amber-300 font-medium"
            >
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Battle Canvas
              </span>
            </Link>
            {isGm && (
              <>
                <Link
                  href="/objects"
                  className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-slate-700 dark:text-slate-300"
                >
                  Object Encyclopedia
                </Link>
              </>
            )}
            <Link
              href="/graveyard"
              className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-slate-700 dark:text-slate-300"
            >
              Graveyard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
