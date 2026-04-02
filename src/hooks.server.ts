import { Effect } from 'effect';
import type { Handle } from '@sveltejs/kit';
import { api } from './convex/_generated/api';
import { ConvexPrivateService } from '$lib/services/convex';
import { ClerkService } from '$lib/services/clerk';
import { runtime } from '$lib/runtime';
import { resolveSiteFromHostname } from '$lib/server/route-resolver.server';
import type { AuthContext } from '$lib/auth/types';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.site = await resolveSiteFromHostname(event.url.hostname);

	const authResult = await runtime
		.runPromise(
			Effect.gen(function* () {
				const clerk = yield* ClerkService;
				const requestUser = yield* clerk.getRequestUser(event);

				if (!requestUser.identity) {
					return null;
				}

				const convex = yield* ConvexPrivateService;

				return yield* convex.mutation({
					func: api.private.auth.syncIdentity,
					args: requestUser.identity
				});
			})
		)
		.catch(() => null);

	const auth: AuthContext = authResult
		? {
				identity: authResult.identity,
				user: authResult.user,
				isAuthenticated: true
			}
		: {
				identity: null,
				user: null,
				isAuthenticated: false
			};

	event.locals.auth = auth;

	return await resolve(event);
};
