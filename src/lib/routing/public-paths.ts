import { base } from '$app/paths';

export function toPublicPath(path: string): string {
	if (!path.startsWith('/')) {
		return path;
	}

	if (!base) {
		return path;
	}

	if (path === '/') {
		return base;
	}

	if (path === base || path.startsWith(`${base}/`)) {
		return path;
	}

	return `${base}${path}`;
}
