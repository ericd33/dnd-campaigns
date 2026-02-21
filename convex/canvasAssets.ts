import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Place an asset on the canvas (GM only)
export const create = mutation({
  args: {
    sceneId: v.id("scenes"),
    gmAssetId: v.id("gmAssets"),
    x: v.number(),
    y: v.number(),
    width: v.number(),
    height: v.number(),
    rotation: v.optional(v.number()),
    characterId: v.optional(v.id("characters")),
  },
  returns: v.id("canvasAssets"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const scene = await ctx.db.get(args.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can place assets");
    }

    // Get the highest zIndex in this scene
    const assets = await ctx.db
      .query("canvasAssets")
      .withIndex("by_scene_zIndex", (q) => q.eq("sceneId", args.sceneId))
      .collect();

    const maxZIndex =
      assets.length > 0 ? Math.max(...assets.map((a) => a.zIndex)) : 0;

    const assetId = await ctx.db.insert("canvasAssets", {
      sceneId: args.sceneId,
      gmAssetId: args.gmAssetId,
      x: args.x,
      y: args.y,
      width: args.width,
      height: args.height,
      rotation: args.rotation ?? 0,
      zIndex: maxZIndex + 1,
      isLocked: false,
      isVisible: true,
      characterId: args.characterId,
    });

    return assetId;
  },
});

// List all assets for a scene (with image URLs)
export const listByScene = query({
  args: { sceneId: v.id("scenes") },
  returns: v.array(
    v.object({
      _id: v.id("canvasAssets"),
      _creationTime: v.number(),
      sceneId: v.id("scenes"),
      gmAssetId: v.id("gmAssets"),
      imageUrl: v.optional(v.string()),
      assetName: v.string(),
      x: v.number(),
      y: v.number(),
      width: v.number(),
      height: v.number(),
      rotation: v.number(),
      zIndex: v.number(),
      isLocked: v.boolean(),
      isVisible: v.boolean(),
      characterId: v.optional(v.id("characters")),
      canMove: v.boolean(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const scene = await ctx.db.get(args.sceneId);
    if (!scene) {
      return [];
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      return [];
    }

    // Check access
    const isGm = campaign.gmId === userId;
    if (!isGm) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", scene.campaignId).eq("userId", userId)
        )
        .unique();
      if (!membership) {
        return [];
      }
    }

    // Get the user's character in this campaign (for player move permissions)
    let userCharacterId: string | null = null;
    if (!isGm) {
      const character = await ctx.db
        .query("characters")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", scene.campaignId).eq("userId", userId)
        )
        .first();
      if (character && character.isAlive) {
        userCharacterId = character._id;
      }
    }

    const assets = await ctx.db
      .query("canvasAssets")
      .withIndex("by_scene_zIndex", (q) => q.eq("sceneId", args.sceneId))
      .collect();

    // Filter hidden assets for non-GMs
    const visibleAssets = isGm
      ? assets
      : assets.filter((a) => a.isVisible);

    // Add image URLs and asset names
    const assetsWithDetails = await Promise.all(
      visibleAssets.map(async (asset) => {
        const gmAsset = await ctx.db.get(asset.gmAssetId);
        let imageUrl: string | undefined;
        let assetName = "Unknown";

        if (gmAsset) {
          imageUrl =
            (await ctx.storage.getUrl(gmAsset.imageStorageId)) ?? undefined;
          assetName = gmAsset.name;
        }

        // Determine if this user can move this asset
        let canMove = false;
        if (isGm && !asset.isLocked) {
          canMove = true;
        } else if (
          !isGm &&
          asset.characterId &&
          asset.characterId === userCharacterId &&
          !asset.isLocked
        ) {
          canMove = true;
        }

        return {
          ...asset,
          imageUrl,
          assetName,
          canMove,
        };
      })
    );

    return assetsWithDetails;
  },
});

// Update asset position/size/rotation
export const updateTransform = mutation({
  args: {
    id: v.id("canvasAssets"),
    x: v.optional(v.number()),
    y: v.optional(v.number()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    rotation: v.optional(v.number()),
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

    if (asset.isLocked) {
      throw new Error("Asset is locked");
    }

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    const isGm = campaign.gmId === userId;

    // Check permissions
    if (!isGm) {
      // Players can only move their own character's token
      if (!asset.characterId) {
        throw new Error("You can only move your own character token");
      }

      const character = await ctx.db.get(asset.characterId);
      if (!character || character.userId !== userId) {
        throw new Error("You can only move your own character token");
      }
    }

    const updates: Partial<{
      x: number;
      y: number;
      width: number;
      height: number;
      rotation: number;
    }> = {};

    if (args.x !== undefined) updates.x = args.x;
    if (args.y !== undefined) updates.y = args.y;
    if (args.width !== undefined) updates.width = args.width;
    if (args.height !== undefined) updates.height = args.height;
    if (args.rotation !== undefined) updates.rotation = args.rotation;

    await ctx.db.patch(args.id, updates);

    return null;
  },
});

// Move asset up in layer order (GM only)
export const moveLayerUp = mutation({
  args: { id: v.id("canvasAssets") },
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can change layer order");
    }

    // Find the asset with the next higher zIndex
    const allAssets = await ctx.db
      .query("canvasAssets")
      .withIndex("by_scene_zIndex", (q) => q.eq("sceneId", asset.sceneId))
      .collect();

    const sortedAssets = allAssets.sort((a, b) => a.zIndex - b.zIndex);
    const currentIndex = sortedAssets.findIndex((a) => a._id === args.id);

    if (currentIndex < sortedAssets.length - 1) {
      const nextAsset = sortedAssets[currentIndex + 1];
      // Swap zIndex values
      await ctx.db.patch(args.id, { zIndex: nextAsset.zIndex });
      await ctx.db.patch(nextAsset._id, { zIndex: asset.zIndex });
    }

    return null;
  },
});

// Move asset down in layer order (GM only)
export const moveLayerDown = mutation({
  args: { id: v.id("canvasAssets") },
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can change layer order");
    }

    // Find the asset with the next lower zIndex
    const allAssets = await ctx.db
      .query("canvasAssets")
      .withIndex("by_scene_zIndex", (q) => q.eq("sceneId", asset.sceneId))
      .collect();

    const sortedAssets = allAssets.sort((a, b) => a.zIndex - b.zIndex);
    const currentIndex = sortedAssets.findIndex((a) => a._id === args.id);

    if (currentIndex > 0) {
      const prevAsset = sortedAssets[currentIndex - 1];
      // Swap zIndex values
      await ctx.db.patch(args.id, { zIndex: prevAsset.zIndex });
      await ctx.db.patch(prevAsset._id, { zIndex: asset.zIndex });
    }

    return null;
  },
});

// Toggle lock state (GM only)
export const toggleLock = mutation({
  args: { id: v.id("canvasAssets") },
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can lock/unlock assets");
    }

    await ctx.db.patch(args.id, { isLocked: !asset.isLocked });

    return null;
  },
});

// Toggle visibility (GM only - hidden assets only visible to GM)
export const toggleVisibility = mutation({
  args: { id: v.id("canvasAssets") },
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can change visibility");
    }

    await ctx.db.patch(args.id, { isVisible: !asset.isVisible });

    return null;
  },
});

// Link an asset to a character (GM only)
export const linkToCharacter = mutation({
  args: {
    id: v.id("canvasAssets"),
    characterId: v.union(v.id("characters"), v.null()),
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can link assets to characters");
    }

    // Verify character is in this campaign if not null
    if (args.characterId) {
      const character = await ctx.db.get(args.characterId);
      if (!character || character.campaignId !== scene.campaignId) {
        throw new Error("Character must be in the same campaign");
      }
    }

    await ctx.db.patch(args.id, {
      characterId: args.characterId ?? undefined,
    });

    return null;
  },
});

// Remove an asset from the canvas (GM only)
export const remove = mutation({
  args: { id: v.id("canvasAssets") },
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

    const scene = await ctx.db.get(asset.sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can remove assets");
    }

    await ctx.db.delete(args.id);

    return null;
  },
});
