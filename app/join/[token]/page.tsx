"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export default function JoinCampaignPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const invitation = useQuery(api.invitations.getByToken, { token });
  const acceptInvitation = useMutation(api.invitations.accept);

  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (invitation === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (invitation === null) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            Invalid Invitation
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            This invitation link is invalid or has been revoked.
          </p>
          <Link href="/" className="text-amber-600 hover:text-amber-700 font-medium">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (invitation.status === "accepted") {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            Already Accepted
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            This invitation has already been accepted.
          </p>
          <Link
            href={`/campaigns/${invitation.campaignId}`}
            className="text-amber-600 hover:text-amber-700 font-medium"
          >
            Go to Campaign
          </Link>
        </div>
      </div>
    );
  }

  if (invitation.isExpired || invitation.status === "expired") {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            Invitation Expired
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            This invitation has expired. Please ask the GM for a new one.
          </p>
          <Link href="/" className="text-amber-600 hover:text-amber-700 font-medium">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleAccept = async () => {
    setIsAccepting(true);
    setError(null);

    try {
      const campaignId = await acceptInvitation({ token });
      router.push(`/campaigns/${campaignId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept invitation");
      setIsAccepting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-8 max-w-md w-full text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">
          You Are Invited!
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          You have been invited to join a campaign
        </p>

        <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-4 mb-6">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
            {invitation.campaignName}
          </h2>
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Invitation sent to: {invitation.email}
        </p>

        {error && (
          <div className="bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-lg p-3 mb-6">
            <p className="text-rose-700 dark:text-rose-300 text-sm">{error}</p>
          </div>
        )}

        <button
          onClick={handleAccept}
          disabled={isAccepting}
          className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white py-3 rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
        >
          {isAccepting ? "Joining..." : "Join Campaign"}
        </button>

        <p className="text-xs text-slate-400 dark:text-slate-500 mt-4">
          Expires {new Date(invitation.expiresAt).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
