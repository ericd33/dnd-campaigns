import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

// Feature type union for character sheet templates
export const featureType = v.union(
  v.literal("picture"),
  v.literal("miniature"),
  v.literal("name"),
  v.literal("surname"),
  v.literal("bio"),
  v.literal("positiveAttribute"),
  v.literal("negativeAttribute"),
  v.literal("stat"),
  v.literal("inventorySlot")
);

// Invitation status union
export const invitationStatus = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("expired")
);

// Dice type union for rolling
export const diceType = v.union(
  v.literal("d4"),
  v.literal("d6"),
  v.literal("d8"),
  v.literal("d10"),
  v.literal("d12"),
  v.literal("d20"),
  v.literal("d100")
);

export default defineSchema({
  ...authTables,

  // Legacy table from starter template
  numbers: defineTable({
    value: v.number(),
  }),

  // Campaigns created by GMs
  campaigns: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    gmId: v.id("users"),
    createdAt: v.number(),
    isActive: v.boolean(),
  }).index("by_gm", ["gmId"]),

  // Campaign memberships (players who joined campaigns)
  campaignMemberships: defineTable({
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
    joinedAt: v.number(),
    canCreateCharacter: v.boolean(),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_user", ["userId"])
    .index("by_campaign_user", ["campaignId", "userId"]),

  // Feature configurations for campaign character sheet templates
  featureConfigs: defineTable({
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
    .index("by_campaign", ["campaignId"])
    .index("by_campaign_order", ["campaignId", "order"]),

  // Player characters
  characters: defineTable({
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
    createdAt: v.number(),
    isAlive: v.boolean(),
    diedAt: v.optional(v.number()),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_user", ["userId"])
    .index("by_campaign_user", ["campaignId", "userId"])
    .index("by_user_alive", ["userId", "isAlive"]),

  // Feature values for character sheets
  featureValues: defineTable({
    characterId: v.id("characters"),
    featureConfigId: v.id("featureConfigs"),
    textValue: v.optional(v.string()),
    numberValue: v.optional(v.number()),
    imageStorageId: v.optional(v.id("_storage")),
  })
    .index("by_character", ["characterId"])
    .index("by_character_config", ["characterId", "featureConfigId"]),

  // GM-global object encyclopedia (items)
  objects: defineTable({
    gmId: v.id("users"),
    name: v.string(),
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_gm", ["gmId"])
    .index("by_gm_name", ["gmId", "name"]),

  // Inventory items (objects assigned to character inventory slots)
  inventoryItems: defineTable({
    characterId: v.id("characters"),
    featureValueId: v.id("featureValues"),
    objectId: v.id("objects"),
    quantity: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_character", ["characterId"])
    .index("by_feature_value", ["featureValueId"]),

  // Campaign invitations
  invitations: defineTable({
    campaignId: v.id("campaigns"),
    email: v.string(),
    invitedBy: v.id("users"),
    createdAt: v.number(),
    status: invitationStatus,
    expiresAt: v.number(),
    token: v.string(),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_email", ["email"])
    .index("by_token", ["token"]),

  // ========== CANVAS TABLES ==========

  // Campaign scenes/maps
  scenes: defineTable({
    campaignId: v.id("campaigns"),
    name: v.string(),
    width: v.number(),
    height: v.number(),
    backgroundImageStorageId: v.optional(v.id("_storage")),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_campaign_active", ["campaignId", "isActive"]),

  // GM's reusable asset library
  gmAssets: defineTable({
    gmId: v.id("users"),
    name: v.string(),
    imageStorageId: v.id("_storage"),
    originalWidth: v.number(),
    originalHeight: v.number(),
    tags: v.optional(v.array(v.string())),
    createdAt: v.number(),
  })
    .index("by_gm", ["gmId"])
    .index("by_gm_name", ["gmId", "name"]),

  // Assets placed on canvas scenes
  canvasAssets: defineTable({
    sceneId: v.id("scenes"),
    gmAssetId: v.id("gmAssets"),
    x: v.number(),
    y: v.number(),
    width: v.number(),
    height: v.number(),
    rotation: v.number(),
    zIndex: v.number(),
    isLocked: v.boolean(),
    isVisible: v.boolean(),
    characterId: v.optional(v.id("characters")), // Links asset to character for player movement
  })
    .index("by_scene", ["sceneId"])
    .index("by_scene_zIndex", ["sceneId", "zIndex"]),

  // Dice roll history
  diceRolls: defineTable({
    campaignId: v.id("campaigns"),
    userId: v.id("users"),
    diceType: diceType,
    count: v.number(),
    results: v.array(v.number()),
    total: v.number(),
    modifier: v.number(),
    label: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_campaign_createdAt", ["campaignId", "createdAt"]),

  // User's saved dice presets
  dicePresets: defineTable({
    userId: v.id("users"),
    name: v.string(),
    diceType: diceType,
    count: v.number(),
    modifier: v.number(),
    order: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_order", ["userId", "order"]),
});
