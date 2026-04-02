import type { BrandConfig } from '$lib/domain/brands/config';

export type ResolvedPublicOwner =
	| {
			id: string;
			type: 'user';
			name: string;
	  }
	| {
			id: string;
			type: 'organization';
			name: string;
			slug: string;
	  };

export type ResolvedPublicSite = {
	id: string;
	name: string;
	hostname: string;
	owner: ResolvedPublicOwner;
	createdAtMs: number;
};

export type SiteResolution =
	| { kind: 'brand'; brand: BrandConfig }
	| { kind: 'site'; site: ResolvedPublicSite }
	| { kind: 'unknown' };
