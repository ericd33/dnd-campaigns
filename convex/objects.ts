import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new object in the GM's encyclopedia
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
  },
  returns: v.id("objects"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const objectId = await ctx.db.insert("objects", {
      gmId: userId,
      name: args.name,
      description: args.description,
      imageStorageId: args.imageStorageId,
      createdAt: Date.now(),
    });

    return objectId;
  },
});

// List all objects owned by the current user (GM)
export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("objects"),
      _creationTime: v.number(),
      gmId: v.id("users"),
      name: v.string(),
      description: v.optional(v.string()),
      imageStorageId: v.optional(v.id("_storage")),
      imageUrl: v.optional(v.string()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const objects = await ctx.db
      .query("objects")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    const results = await Promise.all(
      objects.map(async (obj) => {
        let imageUrl: string | undefined;
        if (obj.imageStorageId) {
          imageUrl = await ctx.storage.getUrl(obj.imageStorageId) ?? undefined;
        }
        return {
          ...obj,
          imageUrl,
        };
      })
    );

    // Sort by name
    results.sort((a, b) => a.name.localeCompare(b.name));

    return results;
  },
});

// Get a single object
export const get = query({
  args: { id: v.id("objects") },
  returns: v.union(
    v.object({
      _id: v.id("objects"),
      _creationTime: v.number(),
      gmId: v.id("users"),
      name: v.string(),
      description: v.optional(v.string()),
      imageStorageId: v.optional(v.id("_storage")),
      imageUrl: v.optional(v.string()),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const obj = await ctx.db.get(args.id);
    if (!obj) {
      return null;
    }

    // Only the GM who owns the object can view it
    if (obj.gmId !== userId) {
      return null;
    }

    let imageUrl: string | undefined;
    if (obj.imageStorageId) {
      imageUrl = await ctx.storage.getUrl(obj.imageStorageId) ?? undefined;
    }

    return {
      ...obj,
      imageUrl,
    };
  },
});

// Update an object
export const update = mutation({
  args: {
    id: v.id("objects"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const obj = await ctx.db.get(args.id);
    if (!obj) {
      throw new Error("Object not found");
    }

    if (obj.gmId !== userId) {
      throw new Error("You can only edit your own objects");
    }

    if (args.name !== undefined) {
      await ctx.db.patch(args.id, { name: args.name });
    }
    if (args.description !== undefined) {
      await ctx.db.patch(args.id, { description: args.description });
    }
    if (args.imageStorageId !== undefined) {
      await ctx.db.patch(args.id, { imageStorageId: args.imageStorageId });
    }
    return null;
  },
});

// Delete an object
export const remove = mutation({
  args: { id: v.id("objects") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const obj = await ctx.db.get(args.id);
    if (!obj) {
      throw new Error("Object not found");
    }

    if (obj.gmId !== userId) {
      throw new Error("You can only delete your own objects");
    }

    // Delete all inventory items referencing this object
    const inventoryItems = await ctx.db
      .query("inventoryItems")
      .collect();

    const itemsToDelete = inventoryItems.filter(
      (item) => item.objectId === args.id
    );

    for (const item of itemsToDelete) {
      await ctx.db.delete(item._id);
    }

    await ctx.db.delete(args.id);
    return null;
  },
});

// Search objects by name
export const search = query({
  args: { query: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("objects"),
      _creationTime: v.number(),
      gmId: v.id("users"),
      name: v.string(),
      description: v.optional(v.string()),
      imageStorageId: v.optional(v.id("_storage")),
      imageUrl: v.optional(v.string()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const objects = await ctx.db
      .query("objects")
      .withIndex("by_gm", (q) => q.eq("gmId", userId))
      .collect();

    const searchLower = args.query.toLowerCase();
    const filtered = objects.filter(
      (obj) =>
        obj.name.toLowerCase().includes(searchLower) ||
        obj.description?.toLowerCase().includes(searchLower)
    );

    const results = await Promise.all(
      filtered.map(async (obj) => {
        let imageUrl: string | undefined;
        if (obj.imageStorageId) {
          imageUrl = await ctx.storage.getUrl(obj.imageStorageId) ?? undefined;
        }
        return {
          ...obj,
          imageUrl,
        };
      })
    );

    return results;
  },
});
