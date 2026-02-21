import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new character
export const create = mutation({
  args: { campaignId: v.id("campaigns") },
  returns: v.id("characters"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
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
        throw new Error("You are not a member of this campaign");
      }

      if (!membership.canCreateCharacter) {
        throw new Error("You do not have permission to create a character");
      }
    }

    // Check if user already has an active character in this campaign
    const existingCharacter = await ctx.db
      .query("characters")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", args.campaignId).eq("userId", userId)
      )
      .first();

    if (existingCharacter && existingCharacter.isAlive) {
      throw new Error("You already have an active character in this campaign");
    }

    const characterId = await ctx.db.insert("characters", {
      campaignId: args.campaignId,
      userId,
      createdAt: Date.now(),
      isAlive: true,
    });

    // If user is a player, revoke character creation permission
    if (!isGm) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", args.campaignId).eq("userId", userId)
        )
        .unique();

      if (membership) {
        await ctx.db.patch(membership._id, { canCreateCharacter: false });
      }
    }

    return characterId;
  },
});

// Get a character with its feature values
export const get = query({
  args: { id: v.id("characters") },
  returns: v.union(
    v.object({
      _id: v.id("characters"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      createdAt: v.number(),
      isAlive: v.boolean(),
      diedAt: v.optional(v.number()),
      ownerEmail: v.optional(v.string()),
      campaignName: v.string(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const character = await ctx.db.get(args.id);
    if (!character) {
      return null;
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      return null;
    }

    // Check if user is GM or the character owner
    const isGm = campaign.gmId === userId;
    const isOwner = character.userId === userId;

    if (!isGm && !isOwner) {
      // Check if user is at least a campaign member
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", character.campaignId).eq("userId", userId)
        )
        .unique();

      if (!membership) {
        return null;
      }
    }

    const owner = await ctx.db.get(character.userId);

    return {
      ...character,
      ownerEmail: owner?.email ?? undefined,
      campaignName: campaign.name,
    };
  },
});

// Get active character for current user in a campaign
export const getActiveForCampaign = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.union(
    v.object({
      _id: v.id("characters"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      createdAt: v.number(),
      isAlive: v.boolean(),
      diedAt: v.optional(v.number()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const characters = await ctx.db
      .query("characters")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", args.campaignId).eq("userId", userId)
      )
      .collect();

    const activeCharacter = characters.find((c) => c.isAlive);
    return activeCharacter ?? null;
  },
});

// List all characters in a campaign (GM view)
export const listByCampaign = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.array(
    v.object({
      _id: v.id("characters"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      createdAt: v.number(),
      isAlive: v.boolean(),
      diedAt: v.optional(v.number()),
      ownerEmail: v.optional(v.string()),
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

    // Only GM can see all characters
    if (campaign.gmId !== userId) {
      return [];
    }

    const characters = await ctx.db
      .query("characters")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const results = await Promise.all(
      characters.map(async (character) => {
        const owner = await ctx.db.get(character.userId);
        return {
          ...character,
          ownerEmail: owner?.email ?? undefined,
        };
      })
    );

    return results;
  },
});

// Kill a character (GM only)
export const kill = mutation({
  args: { id: v.id("characters") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const character = await ctx.db.get(args.id);
    if (!character) {
      throw new Error("Character not found");
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can kill characters");
    }

    if (!character.isAlive) {
      throw new Error("Character is already dead");
    }

    await ctx.db.patch(args.id, {
      isAlive: false,
      diedAt: Date.now(),
    });

    return null;
  },
});

// Get graveyard (all dead characters for current user across all campaigns)
export const getGraveyard = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("characters"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      userId: v.id("users"),
      createdAt: v.number(),
      isAlive: v.boolean(),
      diedAt: v.optional(v.number()),
      campaignName: v.string(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const deadCharacters = await ctx.db
      .query("characters")
      .withIndex("by_user_alive", (q) =>
        q.eq("userId", userId).eq("isAlive", false)
      )
      .collect();

    const results = await Promise.all(
      deadCharacters.map(async (character) => {
        const campaign = await ctx.db.get(character.campaignId);
        return {
          ...character,
          campaignName: campaign?.name ?? "Unknown Campaign",
        };
      })
    );

    // Sort by death time, most recent first
    results.sort((a, b) => (b.diedAt ?? 0) - (a.diedAt ?? 0));

    return results;
  },
});
