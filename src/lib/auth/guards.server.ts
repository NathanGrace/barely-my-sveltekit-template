import { redirect, type RequestEvent } from '@sveltejs/kit';

function toSignInRedirect(url: URL): string {
	const redirectTo = encodeURIComponent(url.pathname + url.search);
	return `/sign-in?redirectTo=${redirectTo}`;
}

export function requireUser(event: Pick<RequestEvent, 'locals' | 'url'>) {
	if (!event.locals.auth.user) {
		throw redirect(303, toSignInRedirect(event.url));
	}

	return event.locals.auth.user;
}
