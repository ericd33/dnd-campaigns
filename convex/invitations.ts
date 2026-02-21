import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Generate a random token
function generateToken(): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Create an invitation (GM only)
export const create = mutation({
  args: {
    campaignId: v.id("campaigns"),
    email: v.string(),
  },
  returns: v.object({
    invitationId: v.id("invitations"),
    token: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can send invitations");
    }

    // Check if there's already a pending invitation for this email
    const existingInvitations = await ctx.db
      .query("invitations")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const pendingInvitation = existingInvitations.find(
      (inv) => inv.email === args.email && inv.status === "pending"
    );

    if (pendingInvitation) {
      throw new Error("There is already a pending invitation for this email");
    }

    // Check if user is already a member
    const users = await ctx.db.query("users").collect();
    const existingUser = users.find((u) => u.email === args.email);

    if (existingUser) {
      const membership = await ctx.db
        .query("campaignMemberships")
        .withIndex("by_campaign_user", (q) =>
          q.eq("campaignId", args.campaignId).eq("userId", existingUser._id)
        )
        .unique();

      if (membership) {
        throw new Error("This user is already a member of the campaign");
      }
    }

    const token = generateToken();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days

    const invitationId = await ctx.db.insert("invitations", {
      campaignId: args.campaignId,
      email: args.email,
      invitedBy: userId,
      createdAt: Date.now(),
      status: "pending",
      expiresAt,
      token,
    });

    // TODO: Send email via Resend when API key is configured

    return { invitationId, token };
  },
});

// List invitations for a campaign (GM only)
export const listByCampaign = query({
  args: { campaignId: v.id("campaigns") },
  returns: v.array(
    v.object({
      _id: v.id("invitations"),
      _creationTime: v.number(),
      campaignId: v.id("campaigns"),
      email: v.string(),
      invitedBy: v.id("users"),
      createdAt: v.number(),
      status: v.union(
        v.literal("pending"),
        v.literal("accepted"),
        v.literal("expired")
      ),
      expiresAt: v.number(),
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

    if (campaign.gmId !== userId) {
      return [];
    }

    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    // Don't expose tokens
    return invitations.map(({ token: _token, ...inv }) => inv);
  },
});

// Get invitation by token (public - for accept page)
export const getByToken = query({
  args: { token: v.string() },
  returns: v.union(
    v.object({
      _id: v.id("invitations"),
      campaignId: v.id("campaigns"),
      campaignName: v.string(),
      email: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("accepted"),
        v.literal("expired")
      ),
      expiresAt: v.number(),
      isExpired: v.boolean(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!invitation) {
      return null;
    }

    const campaign = await ctx.db.get(invitation.campaignId);
    if (!campaign) {
      return null;
    }

    const isExpired = Date.now() > invitation.expiresAt;

    return {
      _id: invitation._id,
      campaignId: invitation.campaignId,
      campaignName: campaign.name,
      email: invitation.email,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      isExpired,
    };
  },
});

// Accept an invitation
export const accept = mutation({
  args: { token: v.string() },
  returns: v.id("campaigns"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!invitation) {
      throw new Error("Invitation not found");
    }

    if (invitation.status !== "pending") {
      throw new Error("Invitation has already been used or expired");
    }

    if (Date.now() > invitation.expiresAt) {
      await ctx.db.patch(invitation._id, { status: "expired" });
      throw new Error("Invitation has expired");
    }

    // Verify the user's email matches the invitation
    const user = await ctx.db.get(userId);
    if (!user || user.email !== invitation.email) {
      throw new Error(
        "This invitation was sent to a different email address"
      );
    }

    // Check if already a member
    const existingMembership = await ctx.db
      .query("campaignMemberships")
      .withIndex("by_campaign_user", (q) =>
        q.eq("campaignId", invitation.campaignId).eq("userId", userId)
      )
      .unique();

    if (existingMembership) {
      throw new Error("You are already a member of this campaign");
    }

    // Create membership
    await ctx.db.insert("campaignMemberships", {
      campaignId: invitation.campaignId,
      userId,
      joinedAt: Date.now(),
      canCreateCharacter: true,
    });

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, { status: "accepted" });

    return invitation.campaignId;
  },
});

// Cancel an invitation (GM only)
export const cancel = mutation({
  args: { id: v.id("invitations") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const invitation = await ctx.db.get(args.id);
    if (!invitation) {
      throw new Error("Invitation not found");
    }

    const campaign = await ctx.db.get(invitation.campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if (campaign.gmId !== userId) {
      throw new Error("Only the GM can cancel invitations");
    }

    await ctx.db.delete(args.id);
    return null;
  },
});

// Get pending invitations for current user's email
export const getMyPendingInvitations = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("invitations"),
      campaignId: v.id("campaigns"),
      campaignName: v.string(),
      token: v.string(),
      expiresAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.email) {
      return [];
    }

    const userEmail = user.email;
    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_email", (q) => q.eq("email", userEmail))
      .collect();

    const pending = invitations.filter(
      (inv) => inv.status === "pending" && Date.now() <= inv.expiresAt
    );

    const results = await Promise.all(
      pending.map(async (inv) => {
        const campaign = await ctx.db.get(inv.campaignId);
        return {
          _id: inv._id,
          campaignId: inv.campaignId,
          campaignName: campaign?.name ?? "Unknown Campaign",
          token: inv.token,
          expiresAt: inv.expiresAt,
        };
      })
    );

    return results;
  },
});
