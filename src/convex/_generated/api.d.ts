/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as authed_auth from '../authed/auth.js';
import type * as authed_helpers from '../authed/helpers.js';
import type * as authed_organizations from '../authed/organizations.js';
import type * as authed_sites from '../authed/sites.js';
import type * as private_auth from '../private/auth.js';
import type * as private_helpers from '../private/helpers.js';
import type * as private_invitations from '../private/invitations.js';
import type * as private_sites from '../private/sites.js';

import type { ApiFromModules, FilterApi, FunctionReference } from 'convex/server';

declare const fullApi: ApiFromModules<{
	'authed/auth': typeof authed_auth;
	'authed/helpers': typeof authed_helpers;
	'authed/organizations': typeof authed_organizations;
	'authed/sites': typeof authed_sites;
	'private/auth': typeof private_auth;
	'private/helpers': typeof private_helpers;
	'private/invitations': typeof private_invitations;
	'private/sites': typeof private_sites;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<typeof fullApi, FunctionReference<any, 'public'>>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, 'internal'>>;

export declare const components: {};
