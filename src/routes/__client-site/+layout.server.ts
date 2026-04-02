import { error } from '@sveltejs/kit';

export const load = async ({ locals }: { locals: App.Locals }) => {
	if (locals.site.kind !== 'site') {
		throw error(404, {
			message: 'Not found',
			kind: 'not_found',
			timestamp: Date.now()
		});
	}

	return {
		site: locals.site.site
	};
};
