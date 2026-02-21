import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Add an item to a character's inventory slot (GM only)
export const addItem = mutation({
  args: {
    characterId: v.id("characters"),
    featureValueId: v.id("featureValues"),
    objectId: v.id("objects"),
    quantity: v.number(),
    notes: v.optional(v.string()),
  },
  returns: v.id("inventoryItems"),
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

    // Only GM can add items
    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can add items to inventory");
    }

    // Verify the object belongs to this GM
    const obj = await ctx.db.get(args.objectId);
    if (!obj || obj.gmId !== userId) {
      throw new Error("Object not found or does not belong to you");
    }

    // Verify the feature value belongs to this character
    const featureValue = await ctx.db.get(args.featureValueId);
    if (!featureValue || featureValue.characterId !== args.characterId) {
      throw new Error("Invalid inventory slot");
    }

    // Verify the feature config is an inventory slot
    const featureConfig = await ctx.db.get(featureValue.featureConfigId);
    if (!featureConfig || featureConfig.featureType !== "inventorySlot") {
      throw new Error("Feature is not an inventory slot");
    }

    const itemId = await ctx.db.insert("inventoryItems", {
      characterId: args.characterId,
      featureValueId: args.featureValueId,
      objectId: args.objectId,
      quantity: args.quantity,
      notes: args.notes,
    });

    return itemId;
  },
});

// Update an inventory item (GM only)
export const updateItem = mutation({
  args: {
    id: v.id("inventoryItems"),
    quantity: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const item = await ctx.db.get(args.id);
    if (!item) {
      throw new Error("Item not found");
    }

    const character = await ctx.db.get(item.characterId);
    if (!character) {
      throw new Error("Character not found");
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Only GM can update items
    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can update inventory items");
    }

    const updates: Partial<{ quantity: number; notes: string }> = {};
    if (args.quantity !== undefined) updates.quantity = args.quantity;
    if (args.notes !== undefined) updates.notes = args.notes;

    await ctx.db.patch(args.id, updates);
    return null;
  },
});

// Remove an item from inventory (GM only)
export const removeItem = mutation({
  args: { id: v.id("inventoryItems") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const item = await ctx.db.get(args.id);
    if (!item) {
      throw new Error("Item not found");
    }

    const character = await ctx.db.get(item.characterId);
    if (!character) {
      throw new Error("Character not found");
    }

    const campaign = await ctx.db.get(character.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Only GM can remove items
    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can remove inventory items");
    }

    await ctx.db.delete(args.id);
    return null;
  },
});

// List all inventory items for a character
export const listByCharacter = query({
  args: { characterId: v.id("characters") },
  returns: v.array(
    v.object({
      _id: v.id("inventoryItems"),
      _creationTime: v.number(),
      characterId: v.id("characters"),
      featureValueId: v.id("featureValues"),
      objectId: v.id("objects"),
      quantity: v.number(),
      notes: v.optional(v.string()),
      objectName: v.string(),
      objectDescription: v.optional(v.string()),
      objectImageUrl: v.optional(v.string()),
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

    const items = await ctx.db
      .query("inventoryItems")
      .withIndex("by_character", (q) => q.eq("characterId", args.characterId))
      .collect();

    const results = await Promise.all(
      items.map(async (item) => {
        const obj = await ctx.db.get(item.objectId);
        let imageUrl: string | undefined;
        if (obj?.imageStorageId) {
          imageUrl = await ctx.storage.getUrl(obj.imageStorageId) ?? undefined;
        }
        return {
          ...item,
          objectName: obj?.name ?? "Unknown",
          objectDescription: obj?.description,
          objectImageUrl: imageUrl,
        };
      })
    );

    return results;
  },
});

// List all inventory items for a specific slot
export const listBySlot = query({
  args: { featureValueId: v.id("featureValues") },
  returns: v.array(
    v.object({
      _id: v.id("inventoryItems"),
      _creationTime: v.number(),
      characterId: v.id("characters"),
      featureValueId: v.id("featureValues"),
      objectId: v.id("objects"),
      quantity: v.number(),
      notes: v.optional(v.string()),
      objectName: v.string(),
      objectDescription: v.optional(v.string()),
      objectImageUrl: v.optional(v.string()),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const featureValue = await ctx.db.get(args.featureValueId);
    if (!featureValue) {
      return [];
    }

    const character = await ctx.db.get(featureValue.characterId);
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

    const items = await ctx.db
      .query("inventoryItems")
      .withIndex("by_feature_value", (q) =>
        q.eq("featureValueId", args.featureValueId)
      )
      .collect();

    const results = await Promise.all(
      items.map(async (item) => {
        const obj = await ctx.db.get(item.objectId);
        let imageUrl: string | undefined;
        if (obj?.imageStorageId) {
          imageUrl = await ctx.storage.getUrl(obj.imageStorageId) ?? undefined;
        }
        return {
          ...item,
          objectName: obj?.name ?? "Unknown",
          objectDescription: obj?.description,
          objectImageUrl: imageUrl,
        };
      })
    );

    return results;
  },
});
