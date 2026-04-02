import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
	users: defineTable({
		primaryEmail: v.string(),
		displayName: v.union(v.null(), v.string()),
		avatarUrl: v.union(v.null(), v.string()),
		status: v.union(v.literal('active'), v.literal('invited'), v.literal('disabled')),
		createdAtMs: v.number(),
		updatedAtMs: v.number()
	}).index('by_primaryEmail', ['primaryEmail']),

	authAccounts: defineTable({
		userId: v.id('users'),
		provider: v.union(v.literal('clerk'), v.literal('workos')),
		providerUserId: v.string(),
		providerOrgId: v.optional(v.string()),
		emailAtProvider: v.union(v.null(), v.string()),
		createdAtMs: v.number(),
		lastLoginAtMs: v.union(v.null(), v.number())
	})
		.index('by_providerAndProviderUserId', ['provider', 'providerUserId'])
		.index('by_userId', ['userId']),

	organizations: defineTable({
		slug: v.string(),
		name: v.string(),
		authMode: v.union(v.literal('clerk'), v.literal('workos')),
		workosConnectionId: v.union(v.null(), v.string()),
		allowedEmailDomains: v.optional(v.array(v.string())),
		createdAtMs: v.number(),
		updatedAtMs: v.number()
	}).index('by_slug', ['slug']),

	memberships: defineTable({
		userId: v.id('users'),
		organizationId: v.id('organizations'),
		role: v.union(v.literal('owner'), v.literal('admin'), v.literal('editor'), v.literal('viewer')),
		createdAtMs: v.number()
	})
		.index('by_userId', ['userId'])
		.index('by_organizationId', ['organizationId'])
		.index('by_organizationIdAndUserId', ['organizationId', 'userId']),

	sites: defineTable({
		ownerType: v.union(v.literal('user'), v.literal('organization')),
		ownerUserId: v.optional(v.id('users')),
		ownerOrganizationId: v.optional(v.id('organizations')),
		name: v.string(),
		createdAtMs: v.number(),
		updatedAtMs: v.number()
	})
		.index('by_ownerUserId', ['ownerUserId'])
		.index('by_ownerOrganizationId', ['ownerOrganizationId']),

	domains: defineTable({
		siteId: v.id('sites'),
		hostname: v.string(),
		isPrimary: v.boolean(),
		createdAtMs: v.number()
	})
		.index('by_hostname', ['hostname'])
		.index('by_siteId', ['siteId']),

	invitations: defineTable({
		organizationId: v.id('organizations'),
		email: v.string(),
		role: v.union(v.literal('admin'), v.literal('editor'), v.literal('viewer')),
		invitedByUserId: v.id('users'),
		token: v.string(),
		expiresAtMs: v.number(),
		acceptedAtMs: v.union(v.null(), v.number()),
		revokedAtMs: v.union(v.null(), v.number()),
		createdAtMs: v.number()
	})
		.index('by_token', ['token'])
		.index('by_organizationId', ['organizationId'])
		.index('by_organizationIdAndEmail', ['organizationId', 'email']),

	userOrganizationPreferences: defineTable({
		userId: v.id('users'),
		organizationId: v.id('organizations'),
		updatedAtMs: v.number()
	}).index('by_userId', ['userId'])
});
