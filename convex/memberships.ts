import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// List all members of a campaign (GM only can see full list with details)
export const listByCampaign = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.array(
    v.object({
      _id: v.id("campaignMemberships"),
      userId: v.id("users"),
      email: v.optional(v.string()),
      joinedAt: v.number(),
      canCreateCharacter: v.boolean(),
      hasActiveCharacter: v.boolean(),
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

    const memberships = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const results = await Promise.all(
      memberships.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        const activeCharacter = await ctx.db
          .query("characters")
          .withIndex("by_campaign_user", (q) =>
            q.eq("campaignId", args.campaignId).eq("userId", m.userId)
          )
          .first();

        return {
          _id: m._id,
          userId: m.userId,
          email: user?.email ?? undefined,
          joinedAt: m.joinedAt,
          canCreateCharacter: m.canCreateCharacter,
          hasActiveCharacter: activeCharacter?.isAlive ?? false,
        };
      })
    );

    return results;
  },
});

// Player leaves a campaign
export const leave = mutation({
  args: { campaignId: v.id("campaigns") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const membership = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", args.campaignId).eq("userId", userId)
      )
      .unique();

    if (!membership) {
      throw new Error("You are not a member of this campaign");
    }

    await ctx.db.delete(membership._id);
    return null;
  },
});

// GM removes a player from the campaign
export const remove = mutation({
  args: {
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== currentUserId) {
      throw new Error("Only the GM can remove players");
    }

    const membership = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", args.campaignId).eq("userId", args.userId)
      )
      .unique();

    if (!membership) {
      throw new Error("User is not a member of this campaign");
    }

    await ctx.db.delete(membership._id);
    return null;
  },
});

// GM toggles whether a player can create a new character
export const setCanCreateCharacter = mutation({
  args: {
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
    canCreateCharacter: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== currentUserId) {
      throw new Error("Only the GM can modify player permissions");
    }

    const membership = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", args.campaignId).eq("userId", args.userId)
      )
      .unique();

    if (!membership) {
      throw new Error("User is not a member of this campaign");
    }

    await ctx.db.patch(membership._id, {
      canCreateCharacter: args.canCreateCharacter,
    });
    return null;
  },
});
