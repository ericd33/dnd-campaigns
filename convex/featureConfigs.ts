import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { featureType } from "./schema";

// Create a new feature config for a campaign template
export const create = mutation({
  args: {
    campaignId: v.id("campaigns"),
    featureType: featureType,
    label: v.string(),
    isRequired: v.boolean(),
    config: v.optional(
      v.object({
        maxLength: v.optional(v.number()),
        minValue: v.optional(v.number()),
        maxValue: v.optional(v.number()),
      })
    ),
  },
  returns: v.id("featureConfigs"),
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
      throw new Error("Only the GM can modify the character template");
    }

    // Get the highest order value to place new feature at the end
    const existingConfigs = await ctx.db
      .query("featureConfigs")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const maxOrder = existingConfigs.reduce(
      (max, config) => Math.max(max, config.order),
      -1
    );

    const featureConfigId = await ctx.db.insert("featureConfigs", {
      campaignId: args.campaignId,
      featureType: args.featureType,
      label: args.label,
      order: maxOrder + 1,
      isRequired: args.isRequired,
      config: args.config,
    });

    return featureConfigId;
  },
});

// List all feature configs for a campaign template
export const list = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.array(
    v.object({
      _id: v.id("featureConfigs"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      featureType: featureType,
      label: v.string(),
      order: v.number(),
      isRequired: v.boolean(),
      config: v.optional(
        v.object({
          maxLength: v.optional(v.number()),
          minValue: v.optional(v.number()),
          maxValue: v.optional(v.number()),
        })
      ),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      return [];
    }

    // Check if user is GM or member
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

    const configs = await ctx.db
      .query("featureConfigs")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    // Sort by order
    configs.sort((a, b) => a.order - b.order);

    return configs;
  },
});

// Update a feature config
export const update = mutation({
  args: {
    id: v.id("featureConfigs"),
    label: v.optional(v.string()),
    isRequired: v.optional(v.boolean()),
    config: v.optional(
      v.object({
        maxLength: v.optional(v.number()),
        minValue: v.optional(v.number()),
        maxValue: v.optional(v.number()),
      })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const featureConfig = await ctx.db.get(args.id);
    if (!featureConfig) {
      throw new Error("Feature config not found");
    }

    const campaign = await ctx.db.get(featureConfig.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can modify the character template");
    }

    const updates: Partial<{
      label: string;
      isRequired: boolean;
      config: {
        maxLength?: number;
        minValue?: number;
        maxValue?: number;
      };
    }> = {};

    if (args.label !== undefined) updates.label = args.label;
    if (args.isRequired !== undefined) updates.isRequired = args.isRequired;
    if (args.config !== undefined) updates.config = args.config;

    await ctx.db.patch(args.id, updates);
    return null;
  },
});

// Delete a feature config
export const remove = mutation({
  args: { id: v.id("featureConfigs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const featureConfig = await ctx.db.get(args.id);
    if (!featureConfig) {
      throw new Error("Feature config not found");
    }

    const campaign = await ctx.db.get(featureConfig.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can modify the character template");
    }

    // Delete all feature values associated with this config
    const values = await ctx.db
      .query("featureValues")
      .withIndex("by_character_config")
      .collect();

    const valuesToDelete = values.filter(
      (v) => v.featureConfigId === args.id
    );

    for (const value of valuesToDelete) {
      await ctx.db.delete(value._id);
    }

    await ctx.db.delete(args.id);
    return null;
  },
});

// Bulk reorder feature configs
export const reorder = mutation({
  args: {
    campaignId: v.id("campaigns"),
    orderedIds: v.array(v.id("featureConfigs")),
  },
  returns: v.null(),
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
      throw new Error("Only the GM can modify the character template");
    }

    // Update order for each config
    for (let i = 0; i < args.orderedIds.length; i++) {
      const config = await ctx.db.get(args.orderedIds[i]);
      if (config && config.campaignId === args.campaignId) {
        await ctx.db.patch(args.orderedIds[i], { order: i });
      }
    }

    return null;
  },
});
