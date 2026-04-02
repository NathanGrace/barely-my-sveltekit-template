import { error } from '@sveltejs/kit';

export const load = () => {
	throw error(404, {
		message: 'Not found',
		kind: 'not_found',
		timestamp: Date.now()
	});
};
