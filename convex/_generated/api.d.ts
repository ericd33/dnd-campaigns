/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as campaigns from "../campaigns.js";
import type * as canvasAssets from "../canvasAssets.js";
import type * as characters from "../characters.js";
import type * as dicePresets from "../dicePresets.js";
import type * as diceRolls from "../diceRolls.js";
import type * as featureConfigs from "../featureConfigs.js";
import type * as featureValues from "../featureValues.js";
import type * as gmAssets from "../gmAssets.js";
import type * as http from "../http.js";
import type * as inventory from "../inventory.js";
import type * as invitations from "../invitations.js";
import type * as memberships from "../memberships.js";
import type * as myFunctions from "../myFunctions.js";
import type * as objects from "../objects.js";
import type * as scenes from "../scenes.js";
import type * as seed from "../seed.js";
import type * as storage from "../storage.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  campaigns: typeof campaigns;
  canvasAssets: typeof canvasAssets;
  characters: typeof characters;
  dicePresets: typeof dicePresets;
  diceRolls: typeof diceRolls;
  featureConfigs: typeof featureConfigs;
  featureValues: typeof featureValues;
  gmAssets: typeof gmAssets;
  http: typeof http;
  inventory: typeof inventory;
  invitations: typeof invitations;
  memberships: typeof memberships;
  myFunctions: typeof myFunctions;
  objects: typeof objects;
  scenes: typeof scenes;
  seed: typeof seed;
  storage: typeof storage;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
