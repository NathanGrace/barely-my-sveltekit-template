import { v } from 'convex/values';
import { privateMutation } from './helpers';

export const syncIdentity = privateMutation({
	args: {
		provider: v.union(v.literal('clerk'), v.literal('workos')),
		providerUserId: v.string(),
		email: v.string(),
		name: v.optional(v.string()),
		avatarUrl: v.optional(v.string()),
		providerOrgId: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		const existingAuthAccount = await ctx.db
			.query('authAccounts')
			.withIndex(
				'by_providerAndProviderUserId',
				(query: {
					eq: (
						field: 'provider',
						value: typeof args.provider
					) => {
						eq: (field: 'providerUserId', value: string) => unknown;
					};
				}) => query.eq('provider', args.provider).eq('providerUserId', args.providerUserId)
			)
			.unique();

		const now = Date.now();
		let userId = existingAuthAccount?.userId ?? null;

		if (!userId) {
			userId = await ctx.db.insert('users', {
				primaryEmail: args.email,
				displayName: args.name ?? null,
				avatarUrl: args.avatarUrl ?? null,
				status: 'active',
				createdAtMs: now,
				updatedAtMs: now
			});

			await ctx.db.insert('authAccounts', {
				userId,
				provider: args.provider,
				providerUserId: args.providerUserId,
				providerOrgId: args.providerOrgId,
				emailAtProvider: args.email,
				createdAtMs: now,
				lastLoginAtMs: now
			});
		} else {
			await ctx.db.patch(existingAuthAccount._id, {
				providerOrgId: args.providerOrgId,
				emailAtProvider: args.email,
				lastLoginAtMs: now
			});
		}

		const user = await ctx.db.get(userId);

		if (!user) {
			throw new Error('Failed to sync internal user');
		}

		await ctx.db.patch(user._id, {
			primaryEmail: args.email,
			displayName: args.name ?? user.displayName,
			avatarUrl: args.avatarUrl ?? user.avatarUrl,
			updatedAtMs: now
		});

		const syncedUser = await ctx.db.get(user._id);

		if (!syncedUser) {
			throw new Error('Failed to reload synced user');
		}

		return {
			identity: args,
			user: {
				id: syncedUser._id,
				primaryEmail: syncedUser.primaryEmail,
				displayName: syncedUser.displayName,
				avatarUrl: syncedUser.avatarUrl,
				status: syncedUser.status,
				createdAtMs: syncedUser.createdAtMs,
				updatedAtMs: syncedUser.updatedAtMs
			}
		};
	}
});
