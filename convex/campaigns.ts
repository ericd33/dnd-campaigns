import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new campaign (user becomes GM)
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
  },
  returns: v.id("campaigns"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const campaignId = await ctx.db.insert("campaigns", {
      name: args.name,
      description: args.description,
      gmId: userId,
      createdAt: Date.now(),
      isActive: true,
    });

    return campaignId;
  },
});

// List all campaigns the user is part of (as GM or player)
export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("campaigns"),
      _creationTime: v.number(),
      name: v.string(),
      description: v.optional(v.string()),
      gmId: v.id("users"),
      createdAt: v.number(),
      isActive: v.boolean(),
      role: v.union(v.literal("gm"), v.literal("player")),
      gmName: v.optional(v.string()),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    // Get campaigns where user is GM
    const gmCampaigns = await ctx.db
      .query("campaigns")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    // Get campaigns where user is a player (member)
    const memberships = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const playerCampaignIds = memberships.map((m) => m.campaignId);
    const playerCampaigns = await Promise.all(
      playerCampaignIds.map((id) => ctx.db.get(id))
    );

    // Combine and format
    const results = [];

    for (const campaign of gmCampaigns) {
      results.push({
        ...campaign,
        role: "gm" as const,
        gmName: undefined,
      });
    }

    for (const campaign of playerCampaigns) {
      if (campaign) {
        const gm = await ctx.db.get(campaign.gmId);
        results.push({
          ...campaign,
          role: "player" as const,
          gmName: gm?.email ?? undefined,
        });
      }
    }

    // Sort by creation time, newest first
    results.sort((a, b) => b.createdAt - a.createdAt);

    return results;
  },
});

// Get a single campaign with role info
export const get = query({
  args: { id: v.id("campaigns") },
  returns: v.union(
    v.object({
      _id: v.id("campaigns"),
      _creationTime: v.number(),
      name: v.string(),
      description: v.optional(v.string()),
      gmId: v.id("users"),
      createdAt: v.number(),
      isActive: v.boolean(),
      role: v.union(v.literal("gm"), v.literal("player")),
      gmName: v.optional(v.string()),
      memberCount: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const campaign = await ctx.db.get(args.id);
    if (!campaign) {
      return null;
    }

    // Determine role
    let role: "gm" | "player";
    if (campaign.gmId === userId) {
      role = "gm";
    } else {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", args.id).eq("userId", userId)
        )
        .unique();
      if (!membership) {
        return null; // User is not part of this campaign
      }
      role = "player";
    }

    // Get member count
    const memberships = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.id))
      .collect();

    const gm = await ctx.db.get(campaign.gmId);

    return {
      ...campaign,
      role,
      gmName: gm?.email ?? undefined,
      memberCount: memberships.length,
    };
  },
});

// Update campaign (GM only)
export const update = mutation({
  args: {
    id: v.id("campaigns"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.id);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can update the campaign");
    }

    const updates: Partial<{
      name: string;
      description: string;
      isActive: boolean;
    }> = {};

    if (args.name !== undefined) updates.name = args.name;
    if (args.description !== undefined) updates.description = args.description;
    if (args.isActive !== undefined) updates.isActive = args.isActive;

    await ctx.db.patch(args.id, updates);
    return null;
  },
});
