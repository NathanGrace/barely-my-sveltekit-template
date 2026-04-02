import { customAction, customMutation, customQuery } from 'convex-helpers/server/customFunctions';
import { action, mutation, query } from '../_generated/server';
import {
	findOrCreateUserFromIdentity,
	getViewerByIdentity,
	normalizeIdentityFromConvex
} from '../lib/auth';

export const authedQuery = customQuery(query, {
	args: {},
	input: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (identity === null) {
			throw new Error('Unauthorized');
		}

		const normalizedIdentity = normalizeIdentityFromConvex(identity);
		const viewer = await getViewerByIdentity(ctx, normalizedIdentity);

		if (!viewer) {
			throw new Error('User account has not been synced yet');
		}

		return { ctx: { ...ctx, identity: normalizedIdentity, viewer }, args: {} };
	}
});

export const authedMutation = customMutation(mutation, {
	args: {},
	input: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (identity === null) {
			throw new Error('Unauthorized');
		}

		const normalizedIdentity = normalizeIdentityFromConvex(identity);
		const viewer = await findOrCreateUserFromIdentity(ctx, normalizedIdentity);

		return { ctx: { ...ctx, identity: normalizedIdentity, viewer }, args: {} };
	}
});

export const authedAction = customAction(action, {
	args: {},
	input: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (identity === null) {
			throw new Error('Unauthorized');
		}

		return { ctx: { ...ctx, identity: normalizeIdentityFromConvex(identity) }, args: {} };
	}
});
