"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Link from "next/link";

export default function CampaignsPage() {
  const campaigns = useQuery(api.campaigns.list);

  if (campaigns === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading campaigns...</p>
        </div>
      </div>
    );
  }

  const gmCampaigns = campaigns.filter((c) => c.role === "gm");
  const playerCampaigns = campaigns.filter((c) => c.role === "player");

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">My Campaigns</h1>
        <Link
          href="/campaigns/new"
          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + New Campaign
        </Link>
      </div>

      {campaigns.length === 0 ? (
        <div className="text-center py-12 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <p className="text-slate-600 dark:text-slate-400 mb-4">You have not joined any campaigns yet.</p>
          <Link
            href="/campaigns/new"
            className="text-amber-600 hover:text-amber-700 font-medium"
          >
            Create your first campaign
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {gmCampaigns.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
                Campaigns I Run (GM)
              </h2>
              <div className="grid gap-4">
                {gmCampaigns.map((campaign) => (
                  <CampaignCard key={campaign._id} campaign={campaign} />
                ))}
              </div>
            </section>
          )}

          {playerCampaigns.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
                Campaigns I Play In
              </h2>
              <div className="grid gap-4">
                {playerCampaigns.map((campaign) => (
                  <CampaignCard key={campaign._id} campaign={campaign} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function CampaignCard({
  campaign,
}: {
  campaign: {
    _id: string;
    name: string;
    description?: string;
    role: "gm" | "player";
    gmName?: string;
    isActive: boolean;
  };
}) {
  return (
    <Link
      href={`/campaigns/${campaign._id}`}
      className="block bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 hover:border-amber-500 dark:hover:border-amber-500 transition-colors group"
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">
            {campaign.name}
          </h3>
          {campaign.description && (
            <p className="text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
              {campaign.description}
            </p>
          )}
          {campaign.role === "player" && campaign.gmName && (
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">
              GM: {campaign.gmName}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 text-xs font-medium rounded ${
              campaign.role === "gm"
                ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
                : "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
            }`}
          >
            {campaign.role === "gm" ? "GM" : "Player"}
          </span>
          {!campaign.isActive && (
            <span className="px-2 py-1 text-xs font-medium rounded bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400">
              Inactive
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
