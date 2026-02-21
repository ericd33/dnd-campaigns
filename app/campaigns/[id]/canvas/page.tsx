"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CanvasPage } from "../../../../components/canvas/CanvasPage";

export default function CampaignCanvasPage() {
  const params = useParams();
  const campaignId = params.id as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });

  if (campaign === undefined) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-900">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div
            className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"
            style={{ animationDelay: "0.1s" }}
          ></div>
          <div
            className="w-2 h-2 bg-slate-600 rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          ></div>
          <p className="ml-2 text-slate-400">Loading canvas...</p>
        </div>
      </div>
    );
  }

  if (campaign === null) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-900 text-white">
        <h1 className="text-2xl font-bold mb-4">Campaign Not Found</h1>
        <p className="text-slate-400 mb-6">
          This campaign does not exist or you do not have access to it.
        </p>
        <Link
          href="/campaigns"
          className="text-amber-500 hover:text-amber-400 font-medium"
        >
          Back to Campaigns
        </Link>
      </div>
    );
  }

  return (
    <CanvasPage
      campaignId={campaignId}
      campaignName={campaign.name}
      isGm={campaign.role === "gm"}
    />
  );
}
