import { error } from '@sveltejs/kit';

export const load = async ({ locals }: { locals: App.Locals }) => {
	if (locals.site.kind !== 'brand') {
		throw error(404, {
			message: 'Not found',
			kind: 'not_found',
			timestamp: Date.now()
		});
	}

	return {
		brand: locals.site.brand
	};
};
