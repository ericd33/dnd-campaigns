"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function CampaignCharactersPage() {
  const params = useParams();
  const campaignId = params.id as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const characters = useQuery(api.characters.listByCampaign, { campaignId });
  const members = useQuery(api.memberships.listByCampaign, { campaignId });

  const killCharacter = useMutation(api.characters.kill);
  const setCanCreateCharacter = useMutation(api.memberships.setCanCreateCharacter);

  if (campaign === undefined || characters === undefined || members === undefined) {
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
          Only the GM can view all characters.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  const aliveCharacters = characters.filter((c) => c.isAlive);
  const deadCharacters = characters.filter((c) => !c.isAlive);

  const handleKill = async (characterId: Id<"characters">) => {
    if (confirm("Are you sure you want to kill this character? This cannot be undone.")) {
      await killCharacter({ id: characterId });
    }
  };

  const handleAllowNewCharacter = async (userId: Id<"users">) => {
    await setCanCreateCharacter({
      campaignId,
      userId,
      canCreateCharacter: true,
    });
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

      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">Characters</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">{campaign.name}</p>

      <div className="space-y-8">
        {/* Active Characters */}
        <section>
          <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
            Active Characters ({aliveCharacters.length})
          </h2>
          {aliveCharacters.length > 0 ? (
            <div className="space-y-3">
              {aliveCharacters.map((character) => (
                <div
                  key={character._id}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex items-center justify-between"
                >
                  <div>
                    <Link
                      href={`/campaigns/${campaignId}/characters/${character._id}`}
                      className="font-medium text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-500"
                    >
                      {character.ownerEmail}
                    </Link>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Created {new Date(character.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/campaigns/${campaignId}/characters/${character._id}`}
                      className="px-3 py-1 text-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => handleKill(character._id)}
                      className="px-3 py-1 text-sm bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 rounded hover:bg-rose-200 dark:hover:bg-rose-900/50 transition-colors"
                    >
                      Kill
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
              No active characters in this campaign.
            </p>
          )}
        </section>

        {/* Dead Characters */}
        {deadCharacters.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
              Graveyard ({deadCharacters.length})
            </h2>
            <div className="space-y-3">
              {deadCharacters.map((character) => {
                const member = members?.find((m) => m.userId === character.userId);
                return (
                  <div
                    key={character._id}
                    className="bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex items-center justify-between"
                  >
                    <div>
                      <Link
                        href={`/campaigns/${campaignId}/characters/${character._id}`}
                        className="font-medium text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-500"
                      >
                        {character.ownerEmail}
                      </Link>
                      <p className="text-sm text-slate-400 dark:text-slate-500">
                        Died {character.diedAt ? new Date(character.diedAt).toLocaleDateString() : "unknown"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/campaigns/${campaignId}/characters/${character._id}`}
                        className="px-3 py-1 text-sm bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                      >
                        View
                      </Link>
                      {member && !member.canCreateCharacter && !member.hasActiveCharacter && (
                        <button
                          onClick={() => handleAllowNewCharacter(character.userId)}
                          className="px-3 py-1 text-sm bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                        >
                          Allow New
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
