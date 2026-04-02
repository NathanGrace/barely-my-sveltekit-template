import type { AuthContext } from '$lib/auth/types';
import type { SiteResolution } from '$lib/server/types/route-resolvers';

declare global {
	namespace App {
		interface Error {
			readonly message: string;
			readonly kind: string;
			readonly timestamp: number;
			readonly traceId?: string;
		}
		interface Locals {
			auth: AuthContext;
			site: SiteResolution;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
