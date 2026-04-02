import { redirect } from '@sveltejs/kit';

export const load = async ({ locals }: { locals: App.Locals }) => {
	if (locals.auth.user) {
		throw redirect(303, '/dashboard');
	}

	return {};
};
