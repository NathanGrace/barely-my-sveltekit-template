import type { UserIdentity } from 'convex/server';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

export type AuthProvider = 'clerk' | 'workos';
export type OrganizationRole = 'owner' | 'admin' | 'editor' | 'viewer';
export type InvitationRole = Exclude<OrganizationRole, 'owner'>;

export type NormalizedIdentity = {
	provider: AuthProvider;
	providerUserId: string;
	email: string;
	name?: string;
	avatarUrl?: string;
	providerOrgId?: string;
};

type ReaderCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriterCtx = Pick<MutationCtx, 'db'>;

export type ResolvedViewer = {
	identity: NormalizedIdentity;
	user: Doc<'users'>;
	authAccount: Doc<'authAccounts'>;
};

export function normalizeHostname(hostname: string) {
	return hostname
		.toLowerCase()
		.trim()
		.replace(/^www\./, '');
}

export function normalizeOrganizationSlug(value: string) {
	return value
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9\s-]/g, '')
		.replace(/\s+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

export function normalizeIdentityFromConvex(identity: UserIdentity): NormalizedIdentity {
	if (typeof identity.subject !== 'string' || identity.subject.length === 0) {
		throw new Error('Authenticated identity is missing a provider user id');
	}

	if (typeof identity.email !== 'string' || identity.email.length === 0) {
		throw new Error('Authenticated identity is missing an email address');
	}

	return {
		provider: 'clerk',
		providerUserId: identity.subject,
		email: identity.email,
		name: typeof identity.name === 'string' && identity.name.length > 0 ? identity.name : undefined,
		avatarUrl:
			typeof identity.pictureUrl === 'string' && identity.pictureUrl.length > 0
				? identity.pictureUrl
				: undefined,
		providerOrgId:
			typeof identity.org_id === 'string' && identity.org_id.length > 0
				? identity.org_id
				: undefined
	};
}

export async function getAuthAccountByIdentity(ctx: ReaderCtx, identity: NormalizedIdentity) {
	return await ctx.db
		.query('authAccounts')
		.withIndex('by_providerAndProviderUserId', (query) =>
			query.eq('provider', identity.provider).eq('providerUserId', identity.providerUserId)
		)
		.unique();
}

export async function getViewerByIdentity(
	ctx: ReaderCtx,
	identity: NormalizedIdentity
): Promise<ResolvedViewer | null> {
	const authAccount = await getAuthAccountByIdentity(ctx, identity);

	if (!authAccount) {
		return null;
	}

	const user = await ctx.db.get(authAccount.userId);

	if (!user) {
		throw new Error('Auth account points to a missing internal user');
	}

	return {
		identity,
		user,
		authAccount
	};
}

export async function createUserFromIdentity(ctx: WriterCtx, identity: NormalizedIdentity) {
	const now = Date.now();

	const userId = await ctx.db.insert('users', {
		primaryEmail: identity.email,
		displayName: identity.name ?? null,
		avatarUrl: identity.avatarUrl ?? null,
		status: 'active',
		createdAtMs: now,
		updatedAtMs: now
	});

	return userId;
}

export async function linkAuthAccount(
	ctx: WriterCtx,
	data: NormalizedIdentity & { userId: Id<'users'> }
) {
	const existing = await ctx.db
		.query('authAccounts')
		.withIndex('by_providerAndProviderUserId', (query) =>
			query.eq('provider', data.provider).eq('providerUserId', data.providerUserId)
		)
		.unique();

	if (existing) {
		if (existing.userId !== data.userId) {
			throw new Error('Provider identity is already linked to another internal user');
		}

		await ctx.db.patch(existing._id, {
			providerOrgId: data.providerOrgId,
			emailAtProvider: data.email,
			lastLoginAtMs: Date.now()
		});

		return existing._id;
	}

	return await ctx.db.insert('authAccounts', {
		userId: data.userId,
		provider: data.provider,
		providerUserId: data.providerUserId,
		providerOrgId: data.providerOrgId,
		emailAtProvider: data.email,
		createdAtMs: Date.now(),
		lastLoginAtMs: Date.now()
	});
}

export async function findOrCreateUserFromIdentity(
	ctx: WriterCtx,
	identity: NormalizedIdentity
): Promise<ResolvedViewer> {
	const existingViewer = await getViewerByIdentity(ctx, identity);

	if (existingViewer) {
		await ctx.db.patch(existingViewer.user._id, {
			primaryEmail: identity.email,
			displayName: identity.name ?? existingViewer.user.displayName,
			avatarUrl: identity.avatarUrl ?? existingViewer.user.avatarUrl,
			updatedAtMs: Date.now()
		});

		await ctx.db.patch(existingViewer.authAccount._id, {
			providerOrgId: identity.providerOrgId,
			emailAtProvider: identity.email,
			lastLoginAtMs: Date.now()
		});

		const user = await ctx.db.get(existingViewer.user._id);
		const authAccount = await ctx.db.get(existingViewer.authAccount._id);

		if (!user || !authAccount) {
			throw new Error('Failed to refresh synced auth records');
		}

		return {
			identity,
			user,
			authAccount
		};
	}

	const userId = await createUserFromIdentity(ctx, identity);
	const authAccountId = await linkAuthAccount(ctx, {
		...identity,
		userId
	});

	const user = await ctx.db.get(userId);
	const authAccount = await ctx.db.get(authAccountId);

	if (!user || !authAccount) {
		throw new Error('Failed to create auth-backed user');
	}

	return {
		identity,
		user,
		authAccount
	};
}

export async function listMembershipsForUser(ctx: ReaderCtx, userId: Id<'users'>) {
	return await ctx.db
		.query('memberships')
		.withIndex('by_userId', (query) => query.eq('userId', userId))
		.collect();
}

export async function getPreferredOrganizationId(ctx: ReaderCtx, userId: Id<'users'>) {
	const preference = await ctx.db
		.query('userOrganizationPreferences')
		.withIndex('by_userId', (query) => query.eq('userId', userId))
		.unique();

	return preference?.organizationId ?? null;
}

export async function setPreferredOrganizationId(
	ctx: WriterCtx,
	userId: Id<'users'>,
	organizationId: Id<'organizations'>
) {
	const existing = await ctx.db
		.query('userOrganizationPreferences')
		.withIndex('by_userId', (query) => query.eq('userId', userId))
		.collect();

	const now = Date.now();
	const [first, ...duplicates] = existing;

	if (first) {
		await ctx.db.patch(first._id, {
			organizationId,
			updatedAtMs: now
		});
	} else {
		await ctx.db.insert('userOrganizationPreferences', {
			userId,
			organizationId,
			updatedAtMs: now
		});
	}

	for (const duplicate of duplicates) {
		await ctx.db.delete(duplicate._id);
	}
}

export async function resolveActiveOrganizationId(ctx: ReaderCtx, userId: Id<'users'>) {
	const memberships = await listMembershipsForUser(ctx, userId);

	if (memberships.length === 0) {
		return null;
	}

	const preferredOrganizationId = await getPreferredOrganizationId(ctx, userId);

	if (
		preferredOrganizationId &&
		memberships.some((membership) => membership.organizationId === preferredOrganizationId)
	) {
		return preferredOrganizationId;
	}

	return memberships[0]?.organizationId ?? null;
}

export async function requireMembership(
	ctx: ReaderCtx,
	userId: Id<'users'>,
	organizationId: Id<'organizations'>,
	allowedRoles?: readonly OrganizationRole[]
) {
	const membership = await ctx.db
		.query('memberships')
		.withIndex('by_organizationIdAndUserId', (query) =>
			query.eq('organizationId', organizationId).eq('userId', userId)
		)
		.unique();

	if (!membership) {
		throw new Error('You are not a member of this organization');
	}

	if (allowedRoles && !allowedRoles.includes(membership.role)) {
		throw new Error('You do not have permission to perform this action');
	}

	return membership;
}

export async function getOrganizationSummary(ctx: ReaderCtx, organizationId: Id<'organizations'>) {
	const organization = await ctx.db.get(organizationId);

	if (!organization) {
		return null;
	}

	return {
		id: organization._id,
		name: organization.name,
		slug: organization.slug,
		authMode: organization.authMode,
		createdAtMs: organization.createdAtMs,
		updatedAtMs: organization.updatedAtMs
	};
}

export async function listOrganizationMembers(ctx: ReaderCtx, organizationId: Id<'organizations'>) {
	const memberships = await ctx.db
		.query('memberships')
		.withIndex('by_organizationId', (query) => query.eq('organizationId', organizationId))
		.collect();

	return await Promise.all(
		memberships.map(async (membership) => {
			const user = await ctx.db.get(membership.userId);

			return {
				id: membership._id,
				role: membership.role,
				user: user
					? {
							id: user._id,
							primaryEmail: user.primaryEmail,
							displayName: user.displayName,
							avatarUrl: user.avatarUrl
						}
					: null
			};
		})
	);
}

export async function listOrganizationInvitations(
	ctx: ReaderCtx,
	organizationId: Id<'organizations'>
) {
	const invitations = await ctx.db
		.query('invitations')
		.withIndex('by_organizationId', (query) => query.eq('organizationId', organizationId))
		.collect();

	return invitations.map((invitation) => ({
		id: invitation._id,
		email: invitation.email,
		role: invitation.role,
		status:
			invitation.revokedAtMs !== null
				? 'revoked'
				: invitation.acceptedAtMs !== null
					? 'accepted'
					: invitation.expiresAtMs < Date.now()
						? 'expired'
						: 'pending',
		createdAtMs: invitation.createdAtMs,
		expiresAtMs: invitation.expiresAtMs
	}));
}
