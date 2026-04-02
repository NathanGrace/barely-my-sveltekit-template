import { redirect } from '@sveltejs/kit';
import { requireUser } from '$lib/auth/guards.server';
import { runtime } from '$lib/runtime';
import { Effect } from 'effect';
import { ConvexPrivateService } from '$lib/services/convex';
import { api } from '../../../../../convex/_generated/api';

export const load = async (event: {
	locals: App.Locals;
	url: URL;
	params: { invitationToken: string };
}) => {
	const currentUser = requireUser(event);

	const accepted = await runtime
		.runPromise(
			Effect.gen(function* () {
				const convex = yield* ConvexPrivateService;

				return yield* convex.mutation({
					func: api.private.invitations.acceptInvitation,
					args: {
						token: event.params.invitationToken,
						userId: currentUser.id
					}
				});
			})
		)
		.catch((error) => {
			return {
				errorMessage: error instanceof Error ? error.message : 'Unable to accept invitation'
			};
		});

	if (
		typeof accepted === 'object' &&
		accepted !== null &&
		'organizationId' in accepted &&
		typeof accepted.organizationId === 'string'
	) {
		throw redirect(303, '/dashboard/organizations');
	}

	return accepted;
};
