"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function InvitePage() {
  const params = useParams();
  const campaignId = params.id as Id<"campaigns">;

  const campaign = useQuery(api.campaigns.get, { id: campaignId });
  const invitations = useQuery(api.invitations.listByCampaign, { campaignId });

  const createInvitation = useMutation(api.invitations.create);
  const cancelInvitation = useMutation(api.invitations.cancel);

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (campaign === undefined || invitations === undefined) {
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
          Only the GM can invite players.
        </p>
        <Link href="/campaigns" className="text-amber-600 hover:text-amber-700 font-medium">
          Back to Campaigns
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const result = await createInvitation({
        campaignId,
        email: email.trim().toLowerCase(),
      });

      // Generate invitation link
      const inviteUrl = `${window.location.origin}/join/${result.token}`;
      setSuccessMessage(`Invitation created! Share this link: ${inviteUrl}`);
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invitation");
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingInvitations = invitations.filter((i) => i.status === "pending");
  const pastInvitations = invitations.filter((i) => i.status !== "pending");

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

      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">Invite Players</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">{campaign.name}</p>

      {/* Invite Form */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 mb-8">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">Send Invitation</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-2 text-slate-800 dark:text-slate-200"
              placeholder="player@example.com"
              required
            />
          </div>

          {error && (
            <div className="bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-lg p-3">
              <p className="text-rose-700 dark:text-rose-300 text-sm">{error}</p>
            </div>
          )}

          {successMessage && (
            <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
              <p className="text-green-700 dark:text-green-300 text-sm break-all">{successMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !email.trim()}
            className="bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Sending..." : "Create Invitation"}
          </button>
        </form>

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-4">
          The player will need to sign up or sign in with this exact email address to join the campaign.
        </p>
      </div>

      {/* Pending Invitations */}
      {pendingInvitations.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
            Pending Invitations
          </h2>
          <div className="space-y-3">
            {pendingInvitations.map((invitation) => (
              <div
                key={invitation._id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">{invitation.email}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => cancelInvitation({ id: invitation._id })}
                  className="px-3 py-1 text-sm text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Invitations */}
      {pastInvitations.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-4">
            Past Invitations
          </h2>
          <div className="space-y-3">
            {pastInvitations.map((invitation) => (
              <div
                key={invitation._id}
                className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-slate-600 dark:text-slate-400">{invitation.email}</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500">
                    {invitation.status === "accepted" ? "Accepted" : "Expired"}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded ${
                    invitation.status === "accepted"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                      : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                  }`}
                >
                  {invitation.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
