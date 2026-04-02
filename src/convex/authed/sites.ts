import { v } from 'convex/values';
import { authedMutation, authedQuery } from './helpers';
import { listMembershipsForUser, normalizeHostname, requireMembership } from '../lib/auth';

export const listSites = authedQuery({
	args: {},
	handler: async (ctx) => {
		const userSites = await ctx.db
			.query('sites')
			.withIndex('by_ownerUserId', (query) => query.eq('ownerUserId', ctx.viewer.user._id))
			.collect();

		const memberships = await listMembershipsForUser(ctx, ctx.viewer.user._id);
		const organizationSites = await Promise.all(
			memberships.map((membership) =>
				ctx.db
					.query('sites')
					.withIndex('by_ownerOrganizationId', (query) =>
						query.eq('ownerOrganizationId', membership.organizationId)
					)
					.collect()
			)
		).then((groups) => groups.flat());

		const allSites = [...userSites, ...organizationSites];
		const uniqueSites = Array.from(new Map(allSites.map((site) => [site._id, site])).values());

		return await Promise.all(
			uniqueSites.map(async (site) => {
				const domains = await ctx.db
					.query('domains')
					.withIndex('by_siteId', (query) => query.eq('siteId', site._id))
					.collect();

				if (site.ownerType === 'user' && site.ownerUserId) {
					const owner = await ctx.db.get(site.ownerUserId);

					return {
						id: site._id,
						name: site.name,
						ownerType: site.ownerType,
						owner: owner ? { id: owner._id, name: owner.displayName ?? owner.primaryEmail } : null,
						domains: domains.map((domain) => ({
							id: domain._id,
							hostname: domain.hostname,
							isPrimary: domain.isPrimary
						}))
					};
				}

				if (site.ownerType === 'organization' && site.ownerOrganizationId) {
					const owner = await ctx.db.get(site.ownerOrganizationId);

					return {
						id: site._id,
						name: site.name,
						ownerType: site.ownerType,
						owner: owner ? { id: owner._id, name: owner.name, slug: owner.slug } : null,
						domains: domains.map((domain) => ({
							id: domain._id,
							hostname: domain.hostname,
							isPrimary: domain.isPrimary
						}))
					};
				}

				return {
					id: site._id,
					name: site.name,
					ownerType: site.ownerType,
					owner: null,
					domains: domains.map((domain) => ({
						id: domain._id,
						hostname: domain.hostname,
						isPrimary: domain.isPrimary
					}))
				};
			})
		);
	}
});

export const createSite = authedMutation({
	args: {
		name: v.string(),
		hostname: v.string(),
		ownerType: v.union(v.literal('user'), v.literal('organization')),
		organizationId: v.optional(v.id('organizations'))
	},
	handler: async (ctx, { name, hostname, ownerType, organizationId }) => {
		const normalizedHostname = normalizeHostname(hostname);

		if (!normalizedHostname) {
			throw new Error('Hostname is required');
		}

		const existingDomain = await ctx.db
			.query('domains')
			.withIndex('by_hostname', (query) => query.eq('hostname', normalizedHostname))
			.unique();

		if (existingDomain) {
			throw new Error('Hostname is already in use');
		}

		const now = Date.now();

		if (ownerType === 'organization') {
			if (!organizationId) {
				throw new Error('Organization id is required for organization-owned sites');
			}

			await requireMembership(ctx, ctx.viewer.user._id, organizationId, [
				'owner',
				'admin',
				'editor'
			]);

			const siteId = await ctx.db.insert('sites', {
				ownerType,
				ownerOrganizationId: organizationId,
				name: name.trim(),
				createdAtMs: now,
				updatedAtMs: now
			});

			await ctx.db.insert('domains', {
				siteId,
				hostname: normalizedHostname,
				isPrimary: true,
				createdAtMs: now
			});

			return { siteId };
		}

		const siteId = await ctx.db.insert('sites', {
			ownerType,
			ownerUserId: ctx.viewer.user._id,
			name: name.trim(),
			createdAtMs: now,
			updatedAtMs: now
		});

		await ctx.db.insert('domains', {
			siteId,
			hostname: normalizedHostname,
			isPrimary: true,
			createdAtMs: now
		});

		return { siteId };
	}
});
