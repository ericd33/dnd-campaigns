"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import Link from "next/link";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-md p-4 border-b border-amber-900/30 flex flex-row justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-amber-500">D&D Campaign Manager</h1>
        </div>
        <div className="flex items-center gap-4">
          <nav className="flex gap-4">
            <Link
              href="/campaigns"
              className="text-slate-300 hover:text-amber-400 transition-colors"
            >
              Campaigns
            </Link>
            <Link
              href="/objects"
              className="text-slate-300 hover:text-amber-400 transition-colors"
            >
              Objects
            </Link>
            <Link
              href="/graveyard"
              className="text-slate-300 hover:text-amber-400 transition-colors"
            >
              Graveyard
            </Link>
          </nav>
          <SignOutButton />
        </div>
      </header>
      <main className="p-8">
        <Dashboard />
      </main>
    </>
  );
}

function SignOutButton() {
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const router = useRouter();
  return (
    <>
      {isAuthenticated && (
        <button
          className="bg-slate-700 hover:bg-slate-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 cursor-pointer"
          onClick={() =>
            void signOut().then(() => {
              router.push("/signin");
            })
          }
        >
          Sign out
        </button>
      )}
    </>
  );
}

function Dashboard() {
  const campaigns = useQuery(api.campaigns.list);
  const pendingInvitations = useQuery(api.invitations.getMyPendingInvitations);

  if (campaigns === undefined) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  const gmCampaigns = campaigns.filter((c) => c.role === "gm");
  const playerCampaigns = campaigns.filter((c) => c.role === "player");

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
        Welcome, Adventurer!
      </h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">
        Manage your campaigns, characters, and items.
      </p>

      {/* Pending Invitations */}
      {pendingInvitations && pendingInvitations.length > 0 && (
        <div className="mb-8 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-amber-800 dark:text-amber-300 mb-4">
            Pending Invitations
          </h2>
          <div className="space-y-3">
            {pendingInvitations.map((invitation) => (
              <div
                key={invitation._id}
                className="flex items-center justify-between bg-white dark:bg-amber-900/30 rounded-lg p-4"
              >
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {invitation.campaignName}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <Link
                  href={`/join/${invitation.token}`}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Join
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* My Campaigns as GM */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
              My Campaigns
            </h2>
            <Link
              href="/campaigns/new"
              className="text-amber-600 hover:text-amber-700 text-sm font-medium"
            >
              + New
            </Link>
          </div>
          {gmCampaigns.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              You have not created any campaigns yet.
            </p>
          ) : (
            <div className="space-y-3">
              {gmCampaigns.slice(0, 3).map((campaign) => (
                <Link
                  key={campaign._id}
                  href={`/campaigns/${campaign._id}`}
                  className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {campaign.name}
                  </p>
                  <span className="text-xs text-purple-600 dark:text-purple-400">GM</span>
                </Link>
              ))}
              {gmCampaigns.length > 3 && (
                <Link
                  href="/campaigns"
                  className="block text-center text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  View all {gmCampaigns.length} campaigns →
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Campaigns I'm Playing In */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Playing In
          </h2>
          {playerCampaigns.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              You have not joined any campaigns as a player yet.
            </p>
          ) : (
            <div className="space-y-3">
              {playerCampaigns.slice(0, 3).map((campaign) => (
                <Link
                  key={campaign._id}
                  href={`/campaigns/${campaign._id}`}
                  className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {campaign.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    GM: {campaign.gmName}
                  </p>
                </Link>
              ))}
              {playerCampaigns.length > 3 && (
                <Link
                  href="/campaigns"
                  className="block text-center text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  View all {playerCampaigns.length} campaigns →
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Quick Links */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Quick Links
          </h2>
          <div className="space-y-2">
            <Link
              href="/campaigns"
              className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-slate-700 dark:text-slate-300"
            >
              All Campaigns
            </Link>
            <Link
              href="/objects"
              className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-slate-700 dark:text-slate-300"
            >
              Object Encyclopedia
            </Link>
            <Link
              href="/graveyard"
              className="block p-3 bg-slate-50 dark:bg-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-slate-700 dark:text-slate-300"
            >
              Graveyard
            </Link>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Summary
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <p className="text-3xl font-bold text-amber-600">{campaigns.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total Campaigns</p>
            </div>
            <div className="text-center p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <p className="text-3xl font-bold text-purple-600">{gmCampaigns.length}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">As GM</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
