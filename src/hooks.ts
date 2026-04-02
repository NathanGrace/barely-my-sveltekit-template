import type { Reroute } from '@sveltejs/kit';
import { BRAND_HOSTS_SET } from '$lib/domain/brands/config';

export const reroute: Reroute = ({ url }) => {
	const path = url.pathname;
	const host = url.hostname.toLowerCase().replace(/^www\./, '');
	const isBrand = BRAND_HOSTS_SET.has(host);

	let target: string | undefined;

	if (
		path.startsWith('/api') ||
		path.startsWith('/_app') ||
		path.startsWith('/@vite') ||
		path.startsWith('/@fs') ||
		path === '/favicon.ico' ||
		path === '/robots.txt'
	) {
		return undefined;
	}

	if (path === '/__blocked' || path.startsWith('/__blocked/')) {
		return undefined;
	}

	if (path.startsWith('/__brand') || path.startsWith('/__client-site')) {
		target = '/__blocked';
	} else {
		const prefix = isBrand ? '/__brand' : '/__client-site';
		target = path === '/' ? prefix : `${prefix}${path}`;
	}

	return target;
};
