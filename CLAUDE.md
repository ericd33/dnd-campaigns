# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev           # Run frontend (Next.js) + backend (Convex) in parallel
npm run dev:frontend  # Run Next.js dev server only
npm run dev:backend   # Run Convex dev server only
npm run build         # Production build
npm run lint          # Run ESLint
npx convex -h         # View all Convex CLI commands
```

## Tech Stack

- **Frontend**: Next.js 16 with React 19, App Router
- **Backend**: Convex (serverless backend with real-time sync)
- **Auth**: Convex Auth with Password provider
- **Styling**: Tailwind CSS 4
- **Language**: TypeScript 5

## Architecture

### Directory Structure
- `app/` - Next.js App Router pages and layouts
- `convex/` - Backend functions, schema, and auth config
- `components/` - React components (ConvexClientProvider wraps the app)

### Frontend Patterns
- Server components use `preloadQuery` for data fetching (see `app/server/`)
- Client components use `useQuery`, `useMutation`, `useConvexAuth` hooks
- Auth middleware in `proxy.ts` protects routes
- `/signin` is the auth page; `/` and `/server` require authentication

### Backend (Convex) Patterns
- Schema defined in `convex/schema.ts`
- Functions use file-based routing: `convex/example.ts` → `api.example.functionName`
- Public functions: `query`, `mutation`, `action`
- Private functions: `internalQuery`, `internalMutation`, `internalAction`
- HTTP endpoints defined in `convex/http.ts`

## Convex Function Guidelines

Always use the new function syntax with argument and return validators:

```typescript
import { query } from "./_generated/server";
import { v } from "convex/values";

export const myQuery = query({
  args: { name: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    return "Hello " + args.name;
  },
});
```

Key rules:
- Functions without a return value must use `returns: v.null()`
- Use `v.id("tableName")` for document ID types in TypeScript: `Id<"tableName">`
- Do NOT use `filter` in queries; use `withIndex` instead
- Actions cannot access `ctx.db`; use `ctx.runQuery`/`ctx.runMutation` instead
- Add `"use node";` at top of files using Node.js built-in modules
- Index names should include all fields: `by_field1_and_field2`

## Function References

```typescript
import { api, internal } from "./_generated/api";

// Call public functions
ctx.runQuery(api.example.myQuery, { arg: "value" });

// Call internal functions
ctx.runMutation(internal.example.myInternalMutation, { arg: "value" });
```

---

## App Specification: D&D Campaign Manager

### Overview

A campaign management app for D&D where GMs create and manage campaigns, and players join to manage their characters. Character sheets are built dynamically using a **Feature + Object** system.

### User Roles

- **GM (Game Master)**: Creates campaigns, designs character sheet templates using Features, manages Objects encyclopedia, invites players
- **Player**: Joins campaigns, manages their characters within the structure the GM defines

### Core Concepts

#### Campaigns
- GMs create campaigns
- Players join via invitation or signup
- GMs can invite non-users via email (auto-creates account and joins campaign)

#### Features (Slots)
Features are pre-coded UI components that define the structure of a character sheet. GMs add Features to define what a character sheet contains. Each Feature type has opinionated styling and behavior.

**GMs can add multiple instances of the same Feature type** (e.g., 6 Stats for STR/DEX/CON/INT/WIS/CHA, multiple Inventory Slots).

| Feature Type | Description |
|--------------|-------------|
| Picture | Character portrait (large image) |
| Miniature | Small token/avatar image |
| Name | Character first name |
| Surname | Character last name |
| Bio | Text area for backstory |
| Positive Attribute | A strength/positive trait |
| Negative Attribute | A flaw/negative trait |
| Stat | Customizable stat (e.g., DEX, WIS, STR) - GM names it |
| Inventory Slot | Container for Objects |

#### Objects (Items)
Objects fill Feature slots (primarily Inventory Slots). GMs create Objects in their personal encyclopedia, which persists across all their campaigns (GM-global).

- Example: "Health Potion", "Longsword", "Magic Ring"
- Objects are reusable across all GM's campaigns
- GM assigns Objects to player Inventory Slots

#### Characters & Graveyard
- **One active character per player per campaign**
- If a character dies, GM can allow the player to create a new one
- Dead characters move to the player's **Graveyard** (visible across all campaigns)
- Players can look back at their fallen characters from any campaign

### Visual Style

Use [Homebrewery's PHB styling](https://github.com/naturalcrit/homebrewery) (`phb.standalone.css`) for the D&D Player's Handbook look. MIT licensed.

### Data Model (Conceptual)

```
Users
  - id, email, name

CampaignMembers (join table)
  - campaignId, oderId, role (GM or Player)

Campaigns
  - id, name, gmId
  - featureTemplate (ordered list of Feature configs)

Characters
  - id, campaignId, userId
  - status: "active" | "dead"
  - featureValues (filled-in Feature data)

FeatureConfig (per campaign template)
  - type, label, order, config (e.g., stat name for Stat type)

Objects (GM-global encyclopedia)
  - id, ownerId (GM), name, description, imageUrl
  - reusable across ALL of GM's campaigns

Invitations
  - campaignId, email, token, status
```

### Key Flows

1. **GM creates campaign** → Adds Features to build character sheet template
2. **GM invites player** → Email via Resend (stubbed for now); if no account, creates one and auto-joins
3. **Player creates character** → Fills in Feature values based on campaign template
4. **GM gives item** → Selects Object from their encyclopedia, assigns to player's Inventory Slot
5. **Character dies** → GM marks as dead; moves to player's Graveyard; GM can allow new character
6. **Player views Graveyard** → Sees all dead characters across all campaigns

### Email Service

Using **Resend** for transactional emails (invitations). Implementation stubbed until API key is configured.
