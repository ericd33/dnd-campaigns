"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import Link from "next/link";
import { useState } from "react";

export default function ObjectsPage() {
  const objects = useQuery(api.objects.list);
  const createObject = useMutation(api.objects.create);
  const removeObject = useMutation(api.objects.remove);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  if (objects === undefined) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
          <div className="w-2 h-2 bg-slate-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
          <p className="ml-2 text-slate-600 dark:text-slate-400">Loading objects...</p>
        </div>
      </div>
    );
  }

  const filteredObjects = searchQuery
    ? objects.filter(
        (obj) =>
          obj.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          obj.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : objects;

  const handleDelete = async (id: Id<"objects">) => {
    if (confirm("Are you sure you want to delete this object? It will be removed from all inventories.")) {
      await removeObject({ id });
    }
  };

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

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200">Object Encyclopedia</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {objects.length} {objects.length === 1 ? "object" : "objects"} in your collection
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + New Object
        </button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search objects..."
          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-2 text-slate-800 dark:text-slate-200"
        />
      </div>

      {objects.length === 0 ? (
        <div className="text-center py-12 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            Your object encyclopedia is empty.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-amber-600 hover:text-amber-700 font-medium"
          >
            Create your first object
          </button>
        </div>
      ) : filteredObjects.length === 0 ? (
        <div className="text-center py-12 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <p className="text-slate-600 dark:text-slate-400">
            No objects match your search.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredObjects.map((obj) => (
            <div
              key={obj._id}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 hover:border-amber-500 dark:hover:border-amber-500 transition-colors"
            >
              <div className="flex gap-4">
                {obj.imageUrl ? (
                  <img
                    src={obj.imageUrl}
                    alt={obj.name}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                    <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {obj.name}
                  </h3>
                  {obj.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {obj.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Link
                  href={`/objects/${obj._id}`}
                  className="flex-1 text-center px-3 py-1 text-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(obj._id)}
                  className="px-3 py-1 text-sm text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateObjectModal
          onClose={() => setShowCreateModal(false)}
          onCreate={createObject}
        />
      )}
    </div>
  );
}

function CreateObjectModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (args: {
    name: string;
    description?: string;
  }) => Promise<Id<"objects">>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      onClose();
    } catch (error) {
      console.error("Failed to create object:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-xl p-6 max-w-lg w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">Create Object</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200"
              placeholder="e.g., Health Potion"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 min-h-[100px]"
              placeholder="Describe the object..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-400 text-white py-2 rounded-lg font-medium transition-colors"
            >
              {isSubmitting ? "Creating..." : "Create Object"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
