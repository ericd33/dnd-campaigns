import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { Scrypt } from "lucia";

const TEST_PLAYER_PASSWORD = "password123";

// Seed data for initial database population
// Run with: npx convex run seed:seedDatabase

export const seedDatabase = internalMutation({
  args: {},
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
    data: v.optional(
      v.object({
        campaignId: v.id("campaigns"),
        player1Id: v.id("users"),
        player2Id: v.id("users"),
        character1Id: v.optional(v.id("characters")),
        character2Id: v.optional(v.id("characters")),
      })
    ),
  }),
  handler: async (ctx) => {
    // Find the GM user (ericdaniele34@gmail.com)
    const users = await ctx.db.query("users").collect();
    const gmUser = users.find((u) => u.email === "ericdaniele34@gmail.com");

    if (!gmUser) {
      return {
        success: false,
        message: "GM user (ericdaniele34@gmail.com) not found. Please sign up first.",
      };
    }

    // Check if Tzia campaign already exists
    const existingCampaigns = await ctx.db
      .query("campaigns")
      .withIndex("by_gm", (q) => q.eq("gmId", gmUser._id))
      .collect();

    let campaign = existingCampaigns.find((c) => c.name === "Tzia");
    let campaignId;

    if (campaign) {
      campaignId = campaign._id;
      console.log("Found existing Tzia campaign:", campaignId);
    } else {
      // Create the Tzia campaign
      campaignId = await ctx.db.insert("campaigns", {
        name: "Tzia",
        description: "A mysterious island where ancient magic stirs and forgotten gods whisper secrets to those brave enough to listen.",
        gmId: gmUser._id,
        createdAt: Date.now(),
        isActive: true,
      });
      console.log("Created Tzia campaign:", campaignId);
    }

    // Create test player accounts (these are mock users for testing)
    const player1Email = "player1@test.dnd";
    const player2Email = "player2@test.dnd";

    let player1 = users.find((u) => u.email === player1Email);
    let player2 = users.find((u) => u.email === player2Email);

    // Create player 1 if doesn't exist
    let player1Id;
    if (!player1) {
      player1Id = await ctx.db.insert("users", {
        email: player1Email,
        name: "Aldric Stoneforge",
      });
      console.log("Created player 1:", player1Id);
    } else {
      player1Id = player1._id;
      console.log("Found existing player 1:", player1Id);
    }

    // Create player 2 if doesn't exist
    let player2Id;
    if (!player2) {
      player2Id = await ctx.db.insert("users", {
        email: player2Email,
        name: "Lyria Shadowmend",
      });
      console.log("Created player 2:", player2Id);
    } else {
      player2Id = player2._id;
      console.log("Found existing player 2:", player2Id);
    }

    // Ensure Convex Auth password accounts exist for both test players so they can sign in.
    for (const { userId, email } of [
      { userId: player1Id, email: player1Email },
      { userId: player2Id, email: player2Email },
    ]) {
      const existingAccount = await ctx.db
        .query("authAccounts")
        .withIndex("providerAndAccountId", (q) =>
          q.eq("provider", "password").eq("providerAccountId", email)
        )
        .unique();
      if (!existingAccount) {
        const secret = await new Scrypt().hash(TEST_PLAYER_PASSWORD);
        await ctx.db.insert("authAccounts", {
          userId,
          provider: "password",
          providerAccountId: email,
          secret,
        });
        console.log("Created password auth account for", email);
      }
    }

    // Add players as campaign members if not already members
    const existingMemberships = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign", (q) => q.eq("campaignId", campaignId))
      .collect();

    const player1Membership = existingMemberships.find((m) => m.userId === player1Id);
    const player2Membership = existingMemberships.find((m) => m.userId === player2Id);

    if (!player1Membership) {
      await ctx.db.insert("campaignMemberships", {
        campaignId,
        userId: player1Id,
        joinedAt: Date.now(),
        canCreateCharacter: false,
      });
      console.log("Added player 1 to campaign");
    }

    if (!player2Membership) {
      await ctx.db.insert("campaignMemberships", {
        campaignId,
        userId: player2Id,
        joinedAt: Date.now(),
        canCreateCharacter: false,
      });
      console.log("Added player 2 to campaign");
    }

    // Get or create feature template
    let configs = await ctx.db
      .query("featureConfigs")
      .withIndex("by_campaign", (q) => q.eq("campaignId", campaignId))
      .collect();

    if (configs.length === 0) {
      // Create the character template if none exists
      const featureConfigs = [
        { featureType: "picture" as const, label: "Picture", isRequired: false, order: 0 },
        { featureType: "miniature" as const, label: "Miniature", isRequired: false, order: 1 },
        { featureType: "name" as const, label: "Name", isRequired: true, order: 2 },
        { featureType: "surname" as const, label: "Surname", isRequired: true, order: 3 },
        { featureType: "bio" as const, label: "Bio", isRequired: true, order: 4 },
        { featureType: "positiveAttribute" as const, label: "Positive Attribute", isRequired: true, order: 5 },
        { featureType: "positiveAttribute" as const, label: "Positive Attribute", isRequired: true, order: 6 },
        { featureType: "positiveAttribute" as const, label: "Positive Attribute", isRequired: true, order: 7 },
        { featureType: "stat" as const, label: "Stat", isRequired: false, order: 8, config: { maxValue: 9999 } },
        { featureType: "inventorySlot" as const, label: "Inventory Slot", isRequired: false, order: 9 },
        { featureType: "inventorySlot" as const, label: "Inventory Slot", isRequired: false, order: 10 },
        { featureType: "inventorySlot" as const, label: "Inventory Slot", isRequired: false, order: 11 },
      ];

      for (const config of featureConfigs) {
        await ctx.db.insert("featureConfigs", {
          campaignId,
          ...config,
        });
      }
      console.log("Created feature template with", featureConfigs.length, "features");

      // Refetch configs after creation
      configs = await ctx.db
        .query("featureConfigs")
        .withIndex("by_campaign", (q) => q.eq("campaignId", campaignId))
        .collect();
    }

    // Sort configs by order
    configs.sort((a, b) => a.order - b.order);

    // Create characters for both players if they don't have one
    const existingCharacters = await ctx.db
      .query("characters")
      .withIndex("by_campaign", (q) => q.eq("campaignId", campaignId))
      .collect();

    const player1Character = existingCharacters.find((c) => c.userId === player1Id && c.isAlive);
    const player2Character = existingCharacters.find((c) => c.userId === player2Id && c.isAlive);

    let character1Id = player1Character?._id;
    let character2Id = player2Character?._id;

    // Helper to find config by type and order
    const findConfig = (type: string, order?: number) => {
      if (order !== undefined) {
        return configs.find((c) => c.featureType === type && c.order === order);
      }
      return configs.find((c) => c.featureType === type);
    };

    // Get all positive attributes in order
    const positiveAttrs = configs.filter((c) => c.featureType === "positiveAttribute").sort((a, b) => a.order - b.order);

    // Create character for player 1 (Aldric Stoneforge - Dwarf Fighter)
    if (!player1Character) {
      character1Id = await ctx.db.insert("characters", {
        campaignId,
        userId: player1Id,
        createdAt: Date.now(),
        isAlive: true,
      });

      const nameConfig = findConfig("name");
      const surnameConfig = findConfig("surname");
      const bioConfig = findConfig("bio");
      const statConfig = findConfig("stat");

      if (nameConfig) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: nameConfig._id, textValue: "Aldric" });
      if (surnameConfig) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: surnameConfig._id, textValue: "Stoneforge" });
      if (bioConfig) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: bioConfig._id, textValue: "Born in the mountain halls of Khaz Modan, Aldric was trained from youth in the ancient art of dwarven combat. When his clan's forge was destroyed by a dragon, he set out to seek revenge and restore his family's honor. His hammer, Oathkeeper, was forged from the last ingot of his clan's legendary steel." });
      if (statConfig) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: statConfig._id, numberValue: 16 });
      if (positiveAttrs[0]) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: positiveAttrs[0]._id, textValue: "Unwavering loyalty to friends and clan" });
      if (positiveAttrs[1]) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: positiveAttrs[1]._id, textValue: "Master craftsman who can repair any weapon" });
      if (positiveAttrs[2]) await ctx.db.insert("featureValues", { characterId: character1Id, featureConfigId: positiveAttrs[2]._id, textValue: "Fearless in the face of danger" });

      console.log("Created character for player 1:", character1Id);
    } else {
      // Check if character has feature values, add them if missing
      const existingValues = await ctx.db
        .query("featureValues")
        .withIndex("by_character", (q) => q.eq("characterId", player1Character._id))
        .collect();

      if (existingValues.length === 0) {
        const nameConfig = findConfig("name");
        const surnameConfig = findConfig("surname");
        const bioConfig = findConfig("bio");
        const statConfig = findConfig("stat");

        if (nameConfig) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: nameConfig._id, textValue: "Aldric" });
        if (surnameConfig) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: surnameConfig._id, textValue: "Stoneforge" });
        if (bioConfig) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: bioConfig._id, textValue: "Born in the mountain halls of Khaz Modan, Aldric was trained from youth in the ancient art of dwarven combat. When his clan's forge was destroyed by a dragon, he set out to seek revenge and restore his family's honor. His hammer, Oathkeeper, was forged from the last ingot of his clan's legendary steel." });
        if (statConfig) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: statConfig._id, numberValue: 16 });
        if (positiveAttrs[0]) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: positiveAttrs[0]._id, textValue: "Unwavering loyalty to friends and clan" });
        if (positiveAttrs[1]) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: positiveAttrs[1]._id, textValue: "Master craftsman who can repair any weapon" });
        if (positiveAttrs[2]) await ctx.db.insert("featureValues", { characterId: player1Character._id, featureConfigId: positiveAttrs[2]._id, textValue: "Fearless in the face of danger" });

        console.log("Added feature values for player 1 character");
      }
    }

    // Create character for player 2 (Lyria Shadowmend - Half-Elf Rogue)
    if (!player2Character) {
      character2Id = await ctx.db.insert("characters", {
        campaignId,
        userId: player2Id,
        createdAt: Date.now(),
        isAlive: true,
      });

      const nameConfig = findConfig("name");
      const surnameConfig = findConfig("surname");
      const bioConfig = findConfig("bio");
      const statConfig = findConfig("stat");

      if (nameConfig) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: nameConfig._id, textValue: "Lyria" });
      if (surnameConfig) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: surnameConfig._id, textValue: "Shadowmend" });
      if (bioConfig) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: bioConfig._id, textValue: "Abandoned at birth on the steps of a thieves' guild, Lyria grew up learning the art of shadows and secrets. She never knew her elven mother or human father, but carries a locket with a mysterious symbol that she believes holds the key to her past. She seeks answers in every shadow and whisper." });
      if (statConfig) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: statConfig._id, numberValue: 17 });
      if (positiveAttrs[0]) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: positiveAttrs[0]._id, textValue: "Quick-witted and silver-tongued" });
      if (positiveAttrs[1]) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: positiveAttrs[1]._id, textValue: "Can blend into any crowd unnoticed" });
      if (positiveAttrs[2]) await ctx.db.insert("featureValues", { characterId: character2Id, featureConfigId: positiveAttrs[2]._id, textValue: "Never abandons a friend in need" });

      console.log("Created character for player 2:", character2Id);
    } else {
      // Check if character has feature values, add them if missing
      const existingValues = await ctx.db
        .query("featureValues")
        .withIndex("by_character", (q) => q.eq("characterId", player2Character._id))
        .collect();

      if (existingValues.length === 0) {
        const nameConfig = findConfig("name");
        const surnameConfig = findConfig("surname");
        const bioConfig = findConfig("bio");
        const statConfig = findConfig("stat");

        if (nameConfig) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: nameConfig._id, textValue: "Lyria" });
        if (surnameConfig) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: surnameConfig._id, textValue: "Shadowmend" });
        if (bioConfig) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: bioConfig._id, textValue: "Abandoned at birth on the steps of a thieves' guild, Lyria grew up learning the art of shadows and secrets. She never knew her elven mother or human father, but carries a locket with a mysterious symbol that she believes holds the key to her past. She seeks answers in every shadow and whisper." });
        if (statConfig) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: statConfig._id, numberValue: 17 });
        if (positiveAttrs[0]) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: positiveAttrs[0]._id, textValue: "Quick-witted and silver-tongued" });
        if (positiveAttrs[1]) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: positiveAttrs[1]._id, textValue: "Can blend into any crowd unnoticed" });
        if (positiveAttrs[2]) await ctx.db.insert("featureValues", { characterId: player2Character._id, featureConfigId: positiveAttrs[2]._id, textValue: "Never abandons a friend in need" });

        console.log("Added feature values for player 2 character");
      }
    }

    // Create some objects in the GM's encyclopedia
    const existingObjects = await ctx.db
      .query("objects")
      .withIndex("by_gm", (q) => q.eq("gmId", gmUser._id))
      .collect();

    if (existingObjects.length <= 1) {
      const objects = [
        { name: "Health Potion", description: "A ruby-red liquid that restores 2d4+2 hit points when consumed." },
        { name: "Longsword", description: "A versatile blade of fine steel. 1d8 slashing damage." },
        { name: "Shortbow", description: "A compact bow for quick shots. 1d6 piercing damage, range 80/320." },
        { name: "Thieves' Tools", description: "A set of lockpicks, small mirrors, and narrow-bladed scissors." },
        { name: "Rope (50 ft)", description: "Hemp rope, sturdy enough to support 500 pounds." },
        { name: "Torch", description: "Burns for 1 hour, providing bright light in a 20-foot radius." },
        { name: "Rations (1 day)", description: "Dried meat, hardtack, and nuts. Enough for one day." },
        { name: "Bedroll", description: "A warm sleeping roll for camping." },
        { name: "Mysterious Locket", description: "A silver locket with an unknown symbol. It feels warm to the touch." },
        { name: "Oathkeeper", description: "A dwarven warhammer forged from legendary steel. +1 to attack and damage rolls." },
      ];

      const existingNames = existingObjects.map((o) => o.name);
      for (const obj of objects) {
        if (!existingNames.includes(obj.name)) {
          await ctx.db.insert("objects", {
            gmId: gmUser._id,
            name: obj.name,
            description: obj.description,
            createdAt: Date.now(),
          });
        }
      }
      console.log("Created objects in encyclopedia");
    }

    return {
      success: true,
      message: "Database seeded successfully!",
      data: {
        campaignId,
        player1Id,
        player2Id,
        character1Id,
        character2Id,
      },
    };
  },
});

// Clear all seeded data (for testing)
export const clearSeedData = internalMutation({
  args: {},
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx) => {
    // Find test players
    const users = await ctx.db.query("users").collect();
    const testPlayers = users.filter(
      (u) => u.email === "player1@test.dnd" || u.email === "player2@test.dnd"
    );

    // Delete their characters and memberships
    for (const player of testPlayers) {
      const characters = await ctx.db
        .query("characters")
        .withIndex("by_user", (q) => q.eq("userId", player._id))
        .collect();

      for (const character of characters) {
        // Delete feature values
        const values = await ctx.db
          .query("featureValues")
          .withIndex("by_character", (q) => q.eq("characterId", character._id))
          .collect();
        for (const value of values) {
          await ctx.db.delete(value._id);
        }
        // Delete inventory items
        const items = await ctx.db
          .query("inventoryItems")
          .withIndex("by_character", (q) => q.eq("characterId", character._id))
          .collect();
        for (const item of items) {
          await ctx.db.delete(item._id);
        }
        await ctx.db.delete(character._id);
      }

      // Delete memberships
      const memberships = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_user", (q) => q.eq("userId", player._id))
        .collect();
      for (const membership of memberships) {
        await ctx.db.delete(membership._id);
      }

      // Delete auth accounts so the seed can re-create them cleanly
      const accounts = await ctx.db
        .query("authAccounts")
        .withIndex("userIdAndProvider", (q) => q.eq("userId", player._id))
        .collect();
      for (const account of accounts) {
        await ctx.db.delete(account._id);
      }

      // Delete the user
      await ctx.db.delete(player._id);
    }

    return {
      success: true,
      message: "Seed data cleared successfully!",
    };
  },
});

// Export current database state for inspection
export const exportDatabaseState = internalQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const campaigns = await ctx.db.query("campaigns").collect();
    const memberships = await ctx.db.query("campaignMemberships").collect();
    const featureConfigs = await ctx.db.query("featureConfigs").collect();
    const characters = await ctx.db.query("characters").collect();
    const featureValues = await ctx.db.query("featureValues").collect();
    const objects = await ctx.db.query("objects").collect();
    const inventoryItems = await ctx.db.query("inventoryItems").collect();
    const invitations = await ctx.db.query("invitations").collect();

    return {
      users: users.map((u) => ({ id: u._id, email: u.email, name: u.name })),
      campaigns: campaigns.map((c) => ({
        id: c._id,
        name: c.name,
        description: c.description,
        gmId: c.gmId,
        gmEmail: users.find((u) => u._id === c.gmId)?.email,
      })),
      memberships: memberships.map((m) => ({
        campaignId: m.campaignId,
        campaignName: campaigns.find((c) => c._id === m.campaignId)?.name,
        userId: m.userId,
        userEmail: users.find((u) => u._id === m.userId)?.email,
        canCreateCharacter: m.canCreateCharacter,
      })),
      featureConfigs: featureConfigs.map((f) => ({
        id: f._id,
        campaignId: f.campaignId,
        campaignName: campaigns.find((c) => c._id === f.campaignId)?.name,
        featureType: f.featureType,
        label: f.label,
        order: f.order,
        isRequired: f.isRequired,
        config: f.config,
      })),
      characters: characters.map((c) => ({
        id: c._id,
        campaignId: c.campaignId,
        campaignName: campaigns.find((camp) => camp._id === c.campaignId)?.name,
        userId: c.userId,
        userEmail: users.find((u) => u._id === c.userId)?.email,
        isAlive: c.isAlive,
      })),
      featureValues: featureValues.map((v) => {
        const config = featureConfigs.find((f) => f._id === v.featureConfigId);
        return {
          characterId: v.characterId,
          featureConfigId: v.featureConfigId,
          label: config?.label,
          textValue: v.textValue,
          numberValue: v.numberValue,
          hasImage: !!v.imageStorageId,
        };
      }),
      objects: objects.map((o) => ({
        id: o._id,
        name: o.name,
        description: o.description,
        gmId: o.gmId,
        gmEmail: users.find((u) => u._id === o.gmId)?.email,
      })),
      inventoryItems: inventoryItems.length,
      invitations: invitations.length,
    };
  },
});
