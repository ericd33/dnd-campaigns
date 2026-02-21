import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Upsert a feature value
export const upsert = mutation({
  args: {
    characterId: v.id("characters"),
    featureConfigId: v.id("featureConfigs"),
    textValue: v.optional(v.string()),
    numberValue: v.optional(v.number()),
  },
  returns: v.id("featureValues"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const character = await ctx.db.get(args.characterId);
    if (!character) {
      throw new Error("Character not found");
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Check if user is GM or character owner
    const isGm = campaign.gmId === userId;
    const isOwner = character.userId === userId;

    if (!isGm && !isOwner) {
      throw new Error("You can only edit your own character");
    }

    // Verify the feature config belongs to the same campaign
    const featureConfig = await ctx.db.get(args.featureConfigId);
    if (!featureConfig || featureConfig.campaignId !== character.campaignId) {
      throw new Error("Invalid feature config");
    }

    // Check if value already exists
    const existingValue = await ctx.db
      .query("featureValues")
      .withIndex("by_character_config", (q) =>
        q
          .eq("characterId", args.characterId)
          .eq("featureConfigId", args.featureConfigId)
      )
      .unique();

    if (existingValue) {
      await ctx.db.patch(existingValue._id, {
        textValue: args.textValue,
        numberValue: args.numberValue,
      });
      return existingValue._id;
    } else {
      const featureValueId = await ctx.db.insert("featureValues", {
        characterId: args.characterId,
        featureConfigId: args.featureConfigId,
        textValue: args.textValue,
        numberValue: args.numberValue,
      });
      return featureValueId;
    }
  },
});

// Set image for a feature value (picture/miniature)
export const setImage = mutation({
  args: {
    characterId: v.id("characters"),
    featureConfigId: v.id("featureConfigs"),
    imageStorageId: v.id("_storage"),
  },
  returns: v.id("featureValues"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const character = await ctx.db.get(args.characterId);
    if (!character) {
      throw new Error("Character not found");
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Check if user is GM or character owner
    const isGm = campaign.gmId === userId;
    const isOwner = character.userId === userId;

    if (!isGm && !isOwner) {
      throw new Error("You can only edit your own character");
    }

    // Verify the feature config belongs to the same campaign
    const featureConfig = await ctx.db.get(args.featureConfigId);
    if (!featureConfig || featureConfig.campaignId !== character.campaignId) {
      throw new Error("Invalid feature config");
    }

    // Check if value already exists
    const existingValue = await ctx.db
      .query("featureValues")
      .withIndex("by_character_config", (q) =>
        q
          .eq("characterId", args.characterId)
          .eq("featureConfigId", args.featureConfigId)
      )
      .unique();

    if (existingValue) {
      await ctx.db.patch(existingValue._id, {
        imageStorageId: args.imageStorageId,
      });
      return existingValue._id;
    } else {
      const featureValueId = await ctx.db.insert("featureValues", {
        characterId: args.characterId,
        featureConfigId: args.featureConfigId,
        imageStorageId: args.imageStorageId,
      });
      return featureValueId;
    }
  },
});

// List all feature values for a character
export const listByCharacter = query({
  args: { characterId: v.id("characters") },
  returns: v.array(
    v.object({
      _id: v.id("featureValues"),
      _creationTime: v.number(),
      characterId: v.id("characters"),
      featureConfigId: v.id("featureConfigs"),
      textValue: v.optional(v.string()),
      numberValue: v.optional(v.number()),
      imageStorageId: v.optional(v.id("_storage")),
      imageUrl: v.optional(v.string()),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const character = await ctx.db.get(args.characterId);
    if (!character) {
      return [];
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      return [];
    }

    // Check if user is GM, owner, or campaign member
    const isGm = campaign.gmId === userId;
    const isOwner = character.userId === userId;

    if (!isGm && !isOwner) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", character.campaignId).eq("userId", userId)
        )
        .unique();

      if (!membership) {
        return [];
      }
    }

    const values = await ctx.db
      .query("featureValues")
      .withIndex("by_character", (q) => q.eq("characterId", args.characterId))
      .collect();

    const results = await Promise.all(
      values.map(async (value) => {
        let imageUrl: string | undefined;
        if (value.imageStorageId) {
          imageUrl = await ctx.storage.getUrl(value.imageStorageId) ?? undefined;
        }
        return {
          ...value,
          imageUrl,
        };
      })
    );

    return results;
  },
});
