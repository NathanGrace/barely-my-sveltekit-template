<script lang="ts">
	import { resolve } from '$app/paths';
	import type { RouteId } from '$app/types';
	import { toPublicPath } from '$lib/routing/public-paths';

	const { data } = $props();
	type AppRouteId = Exclude<RouteId, `/api/${string}` | `${string}[${string}`>;
</script>

<main class="min-h-screen bg-stone-950 px-6 py-16 text-stone-50">
	<div class="mx-auto flex max-w-5xl flex-col gap-10">
		<div class="space-y-4">
			<p class="text-sm font-medium tracking-[0.3em] text-stone-400 uppercase">{data.brand.name}</p>
			<h1 class="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
				{data.brand.marketingHeadline}
			</h1>
			<p class="max-w-2xl text-lg text-stone-300">
				This template mirrors a future Clerk-based `grace-codex` setup: server-protected dashboard,
				multi-host routing, app-owned users/orgs/memberships, and public sites on custom domains.
			</p>
		</div>

		<div class="flex flex-wrap gap-3">
			<a
				href={resolve(toPublicPath('/sign-in') as AppRouteId)}
				class="rounded-md bg-white px-4 py-2 text-sm font-medium text-stone-950"
			>
				Sign in
			</a>
			<a
				href={resolve(toPublicPath('/sign-up') as AppRouteId)}
				class="rounded-md border border-stone-700 px-4 py-2 text-sm font-medium text-stone-100"
			>
				Create account
			</a>
		</div>

		<div class="grid gap-4 md:grid-cols-2">
			<div class="rounded-xl border border-stone-800 bg-stone-900/70 p-5">
				<h2 class="text-lg font-semibold">Brand Host</h2>
				<p class="mt-2 text-sm text-stone-300">
					Use `localhost` or `app.localhost` for the marketing/auth/dashboard side.
				</p>
			</div>
			<div class="rounded-xl border border-stone-800 bg-stone-900/70 p-5">
				<h2 class="text-lg font-semibold">Public Site Host</h2>
				<p class="mt-2 text-sm text-stone-300">
					Create a site in the dashboard with a hostname like `demo.localhost`, then visit that host
					to see the public site route tree.
				</p>
			</div>
		</div>
	</div>
</main>
