import { v } from 'convex/values';
import { privateQuery } from './helpers';
import { normalizeHostname } from '../lib/auth';

export const resolveSiteForHostname = privateQuery({
	args: {
		hostname: v.string()
	},
	handler: async (ctx, { hostname }) => {
		const normalizedHostname = normalizeHostname(hostname);
		const domain = await ctx.db
			.query('domains')
			.withIndex('by_hostname', (query: { eq: (field: 'hostname', value: string) => unknown }) =>
				query.eq('hostname', normalizedHostname)
			)
			.unique();

		if (!domain) {
			return null;
		}

		const site = await ctx.db.get(domain.siteId);

		if (!site) {
			return null;
		}

		if (site.ownerType === 'user' && site.ownerUserId) {
			const user = await ctx.db.get(site.ownerUserId);

			if (!user) {
				return null;
			}

			return {
				id: site._id,
				name: site.name,
				hostname: domain.hostname,
				createdAtMs: site.createdAtMs,
				owner: {
					id: user._id,
					type: 'user' as const,
					name: user.displayName ?? user.primaryEmail
				}
			};
		}

		if (site.ownerType === 'organization' && site.ownerOrganizationId) {
			const organization = await ctx.db.get(site.ownerOrganizationId);

			if (!organization) {
				return null;
			}

			return {
				id: site._id,
				name: site.name,
				hostname: domain.hostname,
				createdAtMs: site.createdAtMs,
				owner: {
					id: organization._id,
					type: 'organization' as const,
					name: organization.name,
					slug: organization.slug
				}
			};
		}

		return null;
	}
});
