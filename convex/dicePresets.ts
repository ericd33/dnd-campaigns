import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { diceType } from "./schema";

// Create a new dice preset
export const create = mutation({
  args: {
    name: v.string(),
    diceType: diceType,
    count: v.number(),
    modifier: v.number(),
  },
  returns: v.id("dicePresets"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get the highest order for this user's presets
    const presets = await ctx.db
      .query("dicePresets")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const maxOrder =
      presets.length > 0 ? Math.max(...presets.map((p) => p.order)) : 0;

    const presetId = await ctx.db.insert("dicePresets", {
      userId,
      name: args.name,
      diceType: args.diceType,
      count: args.count,
      modifier: args.modifier,
      order: maxOrder + 1,
    });

    return presetId;
  },
});

// List user's presets (ordered)
export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("dicePresets"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      diceType: diceType,
      count: v.number(),
      modifier: v.number(),
      order: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const presets = await ctx.db
      .query("dicePresets")
      .withIndex("by_user_order", (q) => q.eq("userId", userId))
      .collect();

    // Sort by order
    return presets.sort((a, b) => a.order - b.order);
  },
});

// Update a preset
export const update = mutation({
  args: {
    id: v.id("dicePresets"),
    name: v.optional(v.string()),
    diceType: v.optional(diceType),
    count: v.optional(v.number()),
    modifier: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const preset = await ctx.db.get(args.id);
    if (!preset) {
      throw new Error("Preset not found");
    }

    if (preset.userId !== userId) {
      throw new Error("You can only update your own presets");
    }

    const updates: Partial<{
      name: string;
      diceType: (typeof args.diceType);
      count: number;
      modifier: number;
    }> = {};

    if (args.name !== undefined) updates.name = args.name;
    if (args.diceType !== undefined) updates.diceType = args.diceType;
    if (args.count !== undefined) updates.count = args.count;
    if (args.modifier !== undefined) updates.modifier = args.modifier;

    await ctx.db.patch(args.id, updates);

    return null;
  },
});

// Reorder presets
export const reorder = mutation({
  args: {
    presetIds: v.array(v.id("dicePresets")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Verify all presets belong to this user
    for (const presetId of args.presetIds) {
      const preset = await ctx.db.get(presetId);
      if (!preset || preset.userId !== userId) {
        throw new Error("Invalid preset ID");
      }
    }

    // Update order for each preset
    for (let i = 0; i < args.presetIds.length; i++) {
      await ctx.db.patch(args.presetIds[i], { order: i + 1 });
    }

    return null;
  },
});

// Delete a preset
export const remove = mutation({
  args: { id: v.id("dicePresets") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const preset = await ctx.db.get(args.id);
    if (!preset) {
      throw new Error("Preset not found");
    }

    if (preset.userId !== userId) {
      throw new Error("You can only delete your own presets");
    }

    await ctx.db.delete(args.id);

    return null;
  },
});
