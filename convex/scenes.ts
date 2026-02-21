import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new scene for a campaign (GM only)
export const create = mutation({
  args: {
    campaignId: v.id("campaigns"),
    name: v.string(),
    width: v.number(),
    height: v.number(),
    backgroundImageStorageId: v.optional(v.id("_storage")),
  },
  returns: v.id("scenes"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can create scenes");
    }

    const sceneId = await ctx.db.insert("scenes", {
      campaignId: args.campaignId,
      name: args.name,
      width: args.width,
      height: args.height,
      backgroundImageStorageId: args.backgroundImageStorageId,
      isActive: false,
      createdAt: Date.now(),
    });

    return sceneId;
  },
});

// List all scenes for a campaign
export const list = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.array(
    v.object({
      _id: v.id("scenes"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      name: v.string(),
      width: v.number(),
      height: v.number(),
      backgroundImageStorageId: v.optional(v.id("_storage")),
      backgroundImageUrl: v.optional(v.string()),
      isActive: v.boolean(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    // Check if user has access to campaign
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      return [];
    }

    const isGm = campaign.gmId === userId;
    if (!isGm) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", args.campaignId).eq("userId", userId)
        )
        .unique();
      if (!membership) {
        return [];
      }
    }

    const scenes = await ctx.db
      .query("scenes")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    // Add background image URLs
    const scenesWithUrls = await Promise.all(
      scenes.map(async (scene) => {
        let backgroundImageUrl: string | undefined;
        if (scene.backgroundImageStorageId) {
          backgroundImageUrl =
            (await ctx.storage.getUrl(scene.backgroundImageStorageId)) ??
            undefined;
        }
        return {
          ...scene,
          backgroundImageUrl,
        };
      })
    );

    return scenesWithUrls;
  },
});

// Get the currently active scene for a campaign with all its assets
export const getActive = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.union(
    v.object({
      _id: v.id("scenes"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      name: v.string(),
      width: v.number(),
      height: v.number(),
      backgroundImageStorageId: v.optional(v.id("_storage")),
      backgroundImageUrl: v.optional(v.string()),
      isActive: v.boolean(),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    // Check if user has access to campaign
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      return null;
    }

    const isGm = campaign.gmId === userId;
    if (!isGm) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", args.campaignId).eq("userId", userId)
        )
        .unique();
      if (!membership) {
        return null;
      }
    }

    const activeScenes = await ctx.db
      .query("scenes")
      .withIndex("by_campaign_active", (q) =>
        q.eq("campaignId", args.campaignId).eq("isActive", true)
      )
      .collect();

    const activeScene = activeScenes[0];
    if (!activeScene) {
      return null;
    }

    let backgroundImageUrl: string | undefined;
    if (activeScene.backgroundImageStorageId) {
      backgroundImageUrl =
        (await ctx.storage.getUrl(activeScene.backgroundImageStorageId)) ??
        undefined;
    }

    return {
      ...activeScene,
      backgroundImageUrl,
    };
  },
});

// Get a single scene by ID
export const get = query({
  args: { id: v.id("scenes") },
  returns: v.union(
    v.object({
      _id: v.id("scenes"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      name: v.string(),
      width: v.number(),
      height: v.number(),
      backgroundImageStorageId: v.optional(v.id("_storage")),
      backgroundImageUrl: v.optional(v.string()),
      isActive: v.boolean(),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const scene = await ctx.db.get(args.id);
    if (!scene) {
      return null;
    }

    // Check if user has access to campaign
    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      return null;
    }

    const isGm = campaign.gmId === userId;
    if (!isGm) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", scene.campaignId).eq("userId", userId)
        )
        .unique();
      if (!membership) {
        return null;
      }
    }

    let backgroundImageUrl: string | undefined;
    if (scene.backgroundImageStorageId) {
      backgroundImageUrl =
        (await ctx.storage.getUrl(scene.backgroundImageStorageId)) ?? undefined;
    }

    return {
      ...scene,
      backgroundImageUrl,
    };
  },
});

// Set a scene as active (GM only)
export const setActive = mutation({
  args: {
    sceneId: v.id("scenes"),
  },
  returns: v.null(),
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
      throw new Error("Only the GM can set the active scene");
    }

    // Deactivate all other scenes in the campaign
    const activeScenes = await ctx.db
      .query("scenes")
      .withIndex("by_campaign_active", (q) =>
        q.eq("campaignId", scene.campaignId).eq("isActive", true)
      )
      .collect();

    for (const activeScene of activeScenes) {
      await ctx.db.patch(activeScene._id, { isActive: false });
    }

    // Activate the selected scene
    await ctx.db.patch(args.sceneId, { isActive: true });

    return null;
  },
});

// Update scene properties (GM only)
export const update = mutation({
  args: {
    id: v.id("scenes"),
    name: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    backgroundImageStorageId: v.optional(v.id("_storage")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const scene = await ctx.db.get(args.id);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can update scenes");
    }

    const updates: Partial<{
      name: string;
      width: number;
      height: number;
      backgroundImageStorageId: typeof args.backgroundImageStorageId;
    }> = {};

    if (args.name !== undefined) updates.name = args.name;
    if (args.width !== undefined) updates.width = args.width;
    if (args.height !== undefined) updates.height = args.height;
    if (args.backgroundImageStorageId !== undefined) {
      updates.backgroundImageStorageId = args.backgroundImageStorageId;
    }

    await ctx.db.patch(args.id, updates);

    return null;
  },
});

// Delete a scene and its assets (GM only)
export const remove = mutation({
  args: { id: v.id("scenes") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const scene = await ctx.db.get(args.id);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const campaign = await ctx.db.get(scene.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can delete scenes");
    }

    // Delete all canvas assets in this scene
    const assets = await ctx.db
      .query("canvasAssets")
      .withIndex("by_scene", (q) => q.eq("sceneId", args.id))
      .collect();

    for (const asset of assets) {
      await ctx.db.delete(asset._id);
    }

    // Delete the background image if exists
    if (scene.backgroundImageStorageId) {
      await ctx.storage.delete(scene.backgroundImageStorageId);
    }

    // Delete the scene
    await ctx.db.delete(args.id);

    return null;
  },
});
