import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/auth/guards.server';

export const load = async (event: { locals: App.Locals; url: URL }) => {
	if (event.locals.site.kind !== 'brand') {
		throw error(404, {
			message: 'Not found',
			kind: 'not_found',
			timestamp: Date.now()
		});
	}

	const currentUser = requireUser(event);

	return {
		currentUser
	};
};
