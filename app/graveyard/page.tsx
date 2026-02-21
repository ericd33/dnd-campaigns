"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Link from "next/link";

export default function GraveyardPage() {
  const deadCharacters = useQuery(api.characters.getGraveyard);

  if (deadCharacters === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading graveyard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link
        href="/"
        className="text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-6 inline-flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Dashboard
      </Link>

      <div className="flex items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">Graveyard</h1>
        <span className="text-slate-500 dark:text-slate-400">
          {deadCharacters.length} fallen {deadCharacters.length === 1 ? "hero" : "heroes"}
        </span>
      </div>

      {deadCharacters.length === 0 ? (
        <div className="text-center py-12 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <p className="text-slate-600 dark:text-slate-400">
            No characters have fallen... yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {deadCharacters.map((character) => (
            <Link
              key={character._id}
              href={`/campaigns/${character.campaignId}/characters/${character._id}`}
              className="block bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                    Character #{character._id.slice(-6)}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">
                    {character.campaignName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400 dark:text-slate-500">
                    Created {new Date(character.createdAt).toLocaleDateString()}
                  </p>
                  {character.diedAt && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Died {new Date(character.diedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
