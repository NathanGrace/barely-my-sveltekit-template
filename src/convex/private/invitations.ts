import { v } from 'convex/values';
import { privateMutation } from './helpers';
export const acceptInvitation = privateMutation({
	args: {
		token: v.string(),
		userId: v.id('users')
	},
	handler: async (ctx, { token, userId }) => {
		const invitation = await ctx.db
			.query('invitations')
			.withIndex('by_token', (query: { eq: (field: 'token', value: string) => unknown }) =>
				query.eq('token', token)
			)
			.unique();

		if (!invitation) {
			throw new Error('Invitation not found');
		}

		if (invitation.revokedAtMs !== null) {
			throw new Error('Invitation has been revoked');
		}

		if (invitation.acceptedAtMs !== null) {
			throw new Error('Invitation has already been accepted');
		}

		if (invitation.expiresAtMs < Date.now()) {
			throw new Error('Invitation has expired');
		}

		const user = await ctx.db.get(userId);

		if (!user) {
			throw new Error('User not found');
		}

		if (user.primaryEmail.trim().toLowerCase() !== invitation.email.trim().toLowerCase()) {
			throw new Error('Signed-in email does not match the invited email');
		}

		const existingMembership = await ctx.db
			.query('memberships')
			.withIndex(
				'by_organizationIdAndUserId',
				(query: {
					eq: (
						field: 'organizationId',
						value: typeof invitation.organizationId
					) => {
						eq: (field: 'userId', value: typeof userId) => unknown;
					};
				}) => query.eq('organizationId', invitation.organizationId).eq('userId', userId)
			)
			.unique();

		if (!existingMembership) {
			await ctx.db.insert('memberships', {
				organizationId: invitation.organizationId,
				userId,
				role: invitation.role,
				createdAtMs: Date.now()
			});
		}

		await ctx.db.patch(invitation._id, {
			acceptedAtMs: Date.now()
		});

		const existingPreference = await ctx.db
			.query('userOrganizationPreferences')
			.withIndex('by_userId', (query: { eq: (field: 'userId', value: typeof userId) => unknown }) =>
				query.eq('userId', userId)
			)
			.collect();

		const [firstPreference, ...duplicatePreferences] = existingPreference;

		if (firstPreference) {
			await ctx.db.patch(firstPreference._id, {
				organizationId: invitation.organizationId,
				updatedAtMs: Date.now()
			});
		} else {
			await ctx.db.insert('userOrganizationPreferences', {
				userId,
				organizationId: invitation.organizationId,
				updatedAtMs: Date.now()
			});
		}

		for (const duplicatePreference of duplicatePreferences) {
			await ctx.db.delete(duplicatePreference._id);
		}

		return {
			organizationId: invitation.organizationId
		};
	}
});
