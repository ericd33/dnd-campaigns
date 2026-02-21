import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { diceType } from "./schema";

// Maximum sides for each dice type
const diceSides: Record<string, number> = {
  d4: 4,
  d6: 6,
  d8: 8,
  d10: 10,
  d12: 12,
  d20: 20,
  d100: 100,
};

// Roll dice (server-side RNG for fairness)
export const roll = mutation({
  args: {
    campaignId: v.id("campaigns"),
    diceType: diceType,
    count: v.number(),
    modifier: v.optional(v.number()),
    label: v.optional(v.string()),
  },
  returns: v.object({
    _id: v.id("diceRolls"),
    results: v.array(v.number()),
    total: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check user has access to campaign
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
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
        throw new Error("You are not a member of this campaign");
      }
    }

    // Validate count
    if (args.count < 1 || args.count > 100) {
      throw new Error("Dice count must be between 1 and 100");
    }

    const sides = diceSides[args.diceType];
    const modifier = args.modifier ?? 0;

    // Roll the dice
    const results: number[] = [];
    for (let i = 0; i < args.count; i++) {
      // Crypto-quality random would be better, but Math.random is fine for D&D
      results.push(Math.floor(Math.random() * sides) + 1);
    }

    const total = results.reduce((sum, r) => sum + r, 0) + modifier;

    const rollId = await ctx.db.insert("diceRolls", {
      campaignId: args.campaignId,
      userId,
      diceType: args.diceType,
      count: args.count,
      results,
      total,
      modifier,
      label: args.label,
      createdAt: Date.now(),
    });

    return {
      _id: rollId,
      results,
      total,
    };
  },
});

// List recent rolls for a campaign (real-time subscription)
export const listRecent = query({
  args: {
    campaignId: v.id("campaigns"),
    limit: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      _id: v.id("diceRolls"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      userName: v.optional(v.string()),
      diceType: diceType,
      count: v.number(),
      results: v.array(v.number()),
      total: v.number(),
      modifier: v.number(),
      label: v.optional(v.string()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    // Check user has access to campaign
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

    const limit = args.limit ?? 50;

    // Get recent rolls
    const rolls = await ctx.db
      .query("diceRolls")
      .withIndex("by_campaign_createdAt", (q) =>
        q.eq("campaignId", args.campaignId)
      )
      .order("desc")
      .take(limit);

    // Add user names
    const rollsWithNames = await Promise.all(
      rolls.map(async (roll) => {
        const user = await ctx.db.get(roll.userId);
        return {
          ...roll,
          userName: user?.email ?? undefined,
        };
      })
    );

    return rollsWithNames;
  },
});

// Get the latest roll (for triggering animations)
export const getLatest = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.union(
    v.object({
      _id: v.id("diceRolls"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      userName: v.optional(v.string()),
      diceType: diceType,
      count: v.number(),
      results: v.array(v.number()),
      total: v.number(),
      modifier: v.number(),
      label: v.optional(v.string()),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    // Check user has access to campaign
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

    const latestRoll = await ctx.db
      .query("diceRolls")
      .withIndex("by_campaign_createdAt", (q) =>
        q.eq("campaignId", args.campaignId)
      )
      .order("desc")
      .first();

    if (!latestRoll) {
      return null;
    }

    const user = await ctx.db.get(latestRoll.userId);

    return {
      ...latestRoll,
      userName: user?.email ?? undefined,
    };
  },
});
