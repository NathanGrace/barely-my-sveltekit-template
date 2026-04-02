import { ConvexPrivateService } from '$lib/services/convex';
import { resolveBrandByHostname } from '$lib/domain/brands/config';
import type { SiteResolution } from '$lib/server/types/route-resolvers';
import { Effect } from 'effect';
import { api } from '../../convex/_generated/api';
import { runtime } from '$lib/runtime';

function normalizeHost(hostname: string) {
	return hostname.toLowerCase().replace(/^www\./, '');
}

export async function resolveSiteFromHostname(hostname: string): Promise<SiteResolution> {
	const normalizedHost = normalizeHost(hostname);
	const brand = resolveBrandByHostname(normalizedHost);

	if (brand) {
		return { kind: 'brand', brand };
	}

	const result = await runtime
		.runPromise(
			Effect.gen(function* () {
				const convex = yield* ConvexPrivateService;

				return yield* convex.query({
					func: api.private.sites.resolveSiteForHostname,
					args: {
						hostname: normalizedHost
					}
				});
			})
		)
		.catch(() => null);

	if (!result) {
		return { kind: 'unknown' };
	}

	return {
		kind: 'site',
		site: result
	};
}
