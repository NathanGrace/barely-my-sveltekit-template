import { v } from 'convex/values';
import { authedMutation, authedQuery } from './helpers';
import {
	getOrganizationSummary,
	getPreferredOrganizationId,
	listMembershipsForUser,
	listOrganizationInvitations,
	listOrganizationMembers,
	normalizeOrganizationSlug,
	requireMembership,
	resolveActiveOrganizationId,
	setPreferredOrganizationId
} from '../lib/auth';

export const listOrganizations = authedQuery({
	args: {},
	handler: async (ctx) => {
		const memberships = await listMembershipsForUser(ctx, ctx.viewer.user._id);
		const preferredOrganizationId = await getPreferredOrganizationId(ctx, ctx.viewer.user._id);

		return await Promise.all(
			memberships.map(async (membership) => {
				const organization = await ctx.db.get(membership.organizationId);

				if (!organization) {
					return null;
				}

				return {
					id: organization._id,
					name: organization.name,
					slug: organization.slug,
					role: membership.role,
					isActive: organization._id === preferredOrganizationId
				};
			})
		).then((organizations) => organizations.filter((organization) => organization !== null));
	}
});

export const getActiveOrganization = authedQuery({
	args: {},
	handler: async (ctx) => {
		const organizationId = await resolveActiveOrganizationId(ctx, ctx.viewer.user._id);

		if (!organizationId) {
			return null;
		}

		const organization = await getOrganizationSummary(ctx, organizationId);

		if (!organization) {
			return null;
		}

		const members = await listOrganizationMembers(ctx, organizationId);

		return {
			...organization,
			members
		};
	}
});

export const getOrganizationRole = authedQuery({
	args: {
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { organizationId }) => {
		const resolvedOrganizationId =
			organizationId ?? (await resolveActiveOrganizationId(ctx, ctx.viewer.user._id));

		if (!resolvedOrganizationId) {
			return null;
		}

		const membership = await requireMembership(ctx, ctx.viewer.user._id, resolvedOrganizationId);

		return membership.role;
	}
});

export const listInvitations = authedQuery({
	args: {
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { organizationId }) => {
		const resolvedOrganizationId =
			organizationId ?? (await resolveActiveOrganizationId(ctx, ctx.viewer.user._id));

		if (!resolvedOrganizationId) {
			return [];
		}

		await requireMembership(ctx, ctx.viewer.user._id, resolvedOrganizationId);

		return await listOrganizationInvitations(ctx, resolvedOrganizationId);
	}
});

export const createOrganization = authedMutation({
	args: {
		name: v.string(),
		slug: v.string()
	},
	handler: async (ctx, { name, slug }) => {
		const normalizedSlug = normalizeOrganizationSlug(slug);

		if (!normalizedSlug) {
			throw new Error('Organization slug is required');
		}

		const existing = await ctx.db
			.query('organizations')
			.withIndex('by_slug', (query) => query.eq('slug', normalizedSlug))
			.unique();

		if (existing) {
			throw new Error('Organization slug is already in use');
		}

		const now = Date.now();
		const organizationId = await ctx.db.insert('organizations', {
			name: name.trim(),
			slug: normalizedSlug,
			authMode: 'clerk',
			workosConnectionId: null,
			createdAtMs: now,
			updatedAtMs: now
		});

		await ctx.db.insert('memberships', {
			organizationId,
			userId: ctx.viewer.user._id,
			role: 'owner',
			createdAtMs: now
		});

		await setPreferredOrganizationId(ctx, ctx.viewer.user._id, organizationId);

		return await getOrganizationSummary(ctx, organizationId);
	}
});

export const setActiveOrganization = authedMutation({
	args: {
		organizationId: v.id('organizations')
	},
	handler: async (ctx, { organizationId }) => {
		await requireMembership(ctx, ctx.viewer.user._id, organizationId);
		await setPreferredOrganizationId(ctx, ctx.viewer.user._id, organizationId);

		return { organizationId };
	}
});

export const inviteMember = authedMutation({
	args: {
		email: v.string(),
		role: v.union(v.literal('admin'), v.literal('editor'), v.literal('viewer')),
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { email, role, organizationId }) => {
		const resolvedOrganizationId =
			organizationId ?? (await resolveActiveOrganizationId(ctx, ctx.viewer.user._id));

		if (!resolvedOrganizationId) {
			throw new Error('No active organization selected');
		}

		await requireMembership(ctx, ctx.viewer.user._id, resolvedOrganizationId, ['owner', 'admin']);

		const normalizedEmail = email.trim().toLowerCase();

		if (!normalizedEmail) {
			throw new Error('Invitation email is required');
		}

		const existingInvitations = await ctx.db
			.query('invitations')
			.withIndex('by_organizationIdAndEmail', (query) =>
				query.eq('organizationId', resolvedOrganizationId).eq('email', normalizedEmail)
			)
			.collect();

		const pendingInvitation = existingInvitations.find(
			(invitation) =>
				invitation.acceptedAtMs === null &&
				invitation.revokedAtMs === null &&
				invitation.expiresAtMs > Date.now()
		);

		if (pendingInvitation) {
			throw new Error('A pending invitation already exists for this email');
		}

		const invitationId = await ctx.db.insert('invitations', {
			organizationId: resolvedOrganizationId,
			email: normalizedEmail,
			role,
			invitedByUserId: ctx.viewer.user._id,
			token: crypto.randomUUID(),
			expiresAtMs: Date.now() + 1000 * 60 * 60 * 24 * 7,
			acceptedAtMs: null,
			revokedAtMs: null,
			createdAtMs: Date.now()
		});

		const invitation = await ctx.db.get(invitationId);

		if (!invitation) {
			throw new Error('Failed to create invitation');
		}

		return {
			id: invitation._id,
			email: invitation.email,
			role: invitation.role,
			token: invitation.token,
			expiresAtMs: invitation.expiresAtMs
		};
	}
});

export const cancelInvitation = authedMutation({
	args: {
		invitationId: v.id('invitations')
	},
	handler: async (ctx, { invitationId }) => {
		const invitation = await ctx.db.get(invitationId);

		if (!invitation) {
			throw new Error('Invitation not found');
		}

		await requireMembership(ctx, ctx.viewer.user._id, invitation.organizationId, [
			'owner',
			'admin'
		]);

		await ctx.db.patch(invitationId, {
			revokedAtMs: Date.now()
		});

		return { invitationId };
	}
});

export const updateMemberRole = authedMutation({
	args: {
		membershipId: v.id('memberships'),
		role: v.union(v.literal('admin'), v.literal('editor'), v.literal('viewer')),
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { membershipId, role, organizationId }) => {
		const membership = await ctx.db.get(membershipId);

		if (!membership) {
			throw new Error('Membership not found');
		}

		if (organizationId && membership.organizationId !== organizationId) {
			throw new Error('Membership does not belong to the selected organization');
		}

		await requireMembership(ctx, ctx.viewer.user._id, membership.organizationId, [
			'owner',
			'admin'
		]);

		if (membership.role === 'owner') {
			throw new Error('Owner roles cannot be changed yet');
		}

		await ctx.db.patch(membershipId, { role });

		return { membershipId, role };
	}
});

export const removeMember = authedMutation({
	args: {
		membershipId: v.id('memberships'),
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { membershipId, organizationId }) => {
		const membership = await ctx.db.get(membershipId);

		if (!membership) {
			throw new Error('Membership not found');
		}

		if (organizationId && membership.organizationId !== organizationId) {
			throw new Error('Membership does not belong to the selected organization');
		}

		await requireMembership(ctx, ctx.viewer.user._id, membership.organizationId, [
			'owner',
			'admin'
		]);

		if (membership.role === 'owner') {
			throw new Error('Owners cannot be removed yet');
		}

		await ctx.db.delete(membershipId);

		return { membershipId };
	}
});
