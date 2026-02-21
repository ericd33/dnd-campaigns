import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new asset in the GM's library
export const create = mutation({
  args: {
    name: v.string(),
    imageStorageId: v.id("_storage"),
    originalWidth: v.number(),
    originalHeight: v.number(),
    tags: v.optional(v.array(v.string())),
  },
  returns: v.id("gmAssets"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const assetId = await ctx.db.insert("gmAssets", {
      gmId: userId,
      name: args.name,
      imageStorageId: args.imageStorageId,
      originalWidth: args.originalWidth,
      originalHeight: args.originalHeight,
      tags: args.tags,
      createdAt: Date.now(),
    });

    return assetId;
  },
});

// List all assets for the current user (GM)
export const list = query({
  args: {
    tag: v.optional(v.string()),
  },
  returns: v.array(
    v.object({
      _id: v.id("gmAssets"),
      _creationTime: v.number(),
      gmId: v.id("users"),
      name: v.string(),
      imageStorageId: v.id("_storage"),
      imageUrl: v.optional(v.string()),
      originalWidth: v.number(),
      originalHeight: v.number(),
      tags: v.optional(v.array(v.string())),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const assets = await ctx.db
      .query("gmAssets")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    // Filter by tag if specified
    let filteredAssets = assets;
    if (args.tag) {
      filteredAssets = assets.filter(
        (asset) => asset.tags && asset.tags.includes(args.tag!)
      );
    }

    // Add image URLs
    const assetsWithUrls = await Promise.all(
      filteredAssets.map(async (asset) => {
        const imageUrl =
          (await ctx.storage.getUrl(asset.imageStorageId)) ?? undefined;
        return {
          ...asset,
          imageUrl,
        };
      })
    );

    return assetsWithUrls;
  },
});

// Get a single asset
export const get = query({
  args: { id: v.id("gmAssets") },
  returns: v.union(
    v.object({
      _id: v.id("gmAssets"),
      _creationTime: v.number(),
      gmId: v.id("users"),
      name: v.string(),
      imageStorageId: v.id("_storage"),
      imageUrl: v.optional(v.string()),
      originalWidth: v.number(),
      originalHeight: v.number(),
      tags: v.optional(v.array(v.string())),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const asset = await ctx.db.get(args.id);
    if (!asset) {
      return null;
    }

    // Only allow viewing own assets
    if (asset.gmId !== userId) {
      return null;
    }

    const imageUrl =
      (await ctx.storage.getUrl(asset.imageStorageId)) ?? undefined;

    return {
      ...asset,
      imageUrl,
    };
  },
});

// Update asset metadata
export const update = mutation({
  args: {
    id: v.id("gmAssets"),
    name: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const asset = await ctx.db.get(args.id);
    if (!asset) {
      throw new Error("Asset not found");
    }

    if (asset.gmId !== userId) {
      throw new Error("You can only update your own assets");
    }

    const updates: Partial<{
      name: string;
      tags: string[];
    }> = {};

    if (args.name !== undefined) updates.name = args.name;
    if (args.tags !== undefined) updates.tags = args.tags;

    await ctx.db.patch(args.id, updates);

    return null;
  },
});

// Delete an asset and cascade to canvasAssets
export const remove = mutation({
  args: { id: v.id("gmAssets") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const asset = await ctx.db.get(args.id);
    if (!asset) {
      throw new Error("Asset not found");
    }

    if (asset.gmId !== userId) {
      throw new Error("You can only delete your own assets");
    }

    // Find and delete all canvasAssets using this gmAsset
    // We need to check all scenes this GM has access to
    const campaigns = await ctx.db
      .query("campaigns")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    for (const campaign of campaigns) {
      const scenes = await ctx.db
        .query("scenes")
        .withIndex("by_campaign", (q) => q.eq("campaignId", campaign._id))
        .collect();

      for (const scene of scenes) {
        const canvasAssets = await ctx.db
          .query("canvasAssets")
          .withIndex("by_scene", (q) => q.eq("sceneId", scene._id))
          .collect();

        for (const canvasAsset of canvasAssets) {
          if (canvasAsset.gmAssetId === args.id) {
            await ctx.db.delete(canvasAsset._id);
          }
        }
      }
    }

    // Delete the image from storage
    await ctx.storage.delete(asset.imageStorageId);

    // Delete the asset
    await ctx.db.delete(args.id);

    return null;
  },
});

// Get all unique tags for the current GM
export const listTags = query({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const assets = await ctx.db
      .query("gmAssets")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    const tagsSet = new Set<string>();
    for (const asset of assets) {
      if (asset.tags) {
        for (const tag of asset.tags) {
          tagsSet.add(tag);
        }
      }
    }

    return Array.from(tagsSet).sort();
  },
});
