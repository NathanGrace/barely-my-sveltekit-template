import { env as privateEnv } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import type { NormalizedIdentity } from '$lib/auth/types';
import { createClerkClient, type User } from '@clerk/backend';
import type { RequestEvent } from '@sveltejs/kit';
import { Data, Effect, Layer, ServiceMap } from 'effect';

export class ClerkError extends Data.TaggedError('ClerkError')<{
	readonly message: string;
	readonly kind: string;
	readonly traceId: string;
	readonly timestamp: number;
	readonly cause?: unknown;
}> {}

type ValidatedRequest = {
	user: User | null;
	identity: NormalizedIdentity | null;
};

interface ClerkDef {
	getRequestUser: (event: RequestEvent) => Effect.Effect<ValidatedRequest, ClerkError>;
}

function createClerkError(message: string, cause?: unknown) {
	return new ClerkError({
		message,
		kind: 'authentication_error',
		traceId: crypto.randomUUID(),
		timestamp: Date.now(),
		cause
	});
}

function normalizeClerkIdentity(user: User): NormalizedIdentity {
	const primaryEmail =
		user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null;

	if (!primaryEmail) {
		throw createClerkError('Authenticated Clerk user is missing an email address');
	}

	return {
		provider: 'clerk',
		providerUserId: user.id,
		email: primaryEmail,
		name:
			[user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
			user.username ||
			undefined,
		avatarUrl: user.imageUrl || undefined
	};
}

export class ClerkService extends ServiceMap.Service<ClerkService, ClerkDef>()('ClerkService') {
	static readonly layer = Layer.sync(ClerkService, () => {
		const clerk = createClerkClient({
			secretKey: privateEnv.CLERK_SECRET_KEY,
			publishableKey: publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY
		});

		const getRequestUser = (event: RequestEvent) =>
			Effect.gen(function* () {
				const auth = yield* Effect.tryPromise({
					try: () => clerk.authenticateRequest(event.request).then((state) => state.toAuth()),
					catch: (error) =>
						createClerkError(
							error instanceof Error ? error.message : 'Failed to authenticate Clerk request',
							error
						)
				});

				if (!auth?.isAuthenticated) {
					return {
						user: null,
						identity: null
					};
				}

				const user = yield* Effect.tryPromise({
					try: () => clerk.users.getUser(auth.userId),
					catch: (error) =>
						createClerkError(
							error instanceof Error ? error.message : 'Failed to load Clerk user',
							error
						)
				});

				return {
					user,
					identity: normalizeClerkIdentity(user)
				};
			});

		return {
			getRequestUser
		};
	});
}
