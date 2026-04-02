type BrandDefinition = {
	readonly id: string;
	readonly domains: ReadonlySet<string>;
	readonly name: string;
	readonly marketingHeadline: string;
};

export const BRANDS = [
	{
		id: 'barely',
		domains: new Set(['localhost', '127.0.0.1', 'app.localhost']),
		name: 'Barely',
		marketingHeadline: 'Clerk now, canonical app auth model, WorkOS-ready later.'
	}
] as const satisfies readonly BrandDefinition[];

export type BrandConfig = (typeof BRANDS)[number];

function normalizeHost(hostname: string) {
	return hostname.toLowerCase().replace(/^www\./, '');
}

const extractedHosts = BRANDS.flatMap((brand) =>
	Array.from(brand.domains).map((domain) => normalizeHost(domain))
);

export const BRAND_HOSTS = Array.from(new Set(extractedHosts)) as readonly string[];
export const BRAND_HOSTS_SET = new Set(BRAND_HOSTS);

export function resolveBrandByHostname(hostname: string): BrandConfig | null {
	const normalizedHost = normalizeHost(hostname);

	return (
		BRANDS.find((brand) =>
			Array.from(brand.domains).some((domain) => normalizeHost(domain) === normalizedHost)
		) ?? null
	);
}
