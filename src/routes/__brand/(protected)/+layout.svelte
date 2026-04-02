<script lang="ts">
	import { resolve } from '$app/paths';
	import type { RouteId } from '$app/types';
	import ConvexWrapper from '$lib/wrappers/ConvexWrapper.svelte';
	import { getClerkContext, setClerkContext } from '$lib/stores/clerk.svelte';
	import { toPublicPath } from '$lib/routing/public-paths';

	const { children, data } = $props();
	setClerkContext();
	const clerkContext = getClerkContext();
	type AppRouteId = Exclude<RouteId, `/api/${string}` | `${string}[${string}`>;
</script>

<ConvexWrapper>
	<div class="min-h-screen bg-stone-100 text-stone-900">
		<header class="border-b border-stone-200 bg-white">
			<div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
				<div class="flex items-center gap-6">
					<a
						href={resolve(toPublicPath('/dashboard') as AppRouteId)}
						class="text-sm font-semibold tracking-tight"
					>
						Dashboard
					</a>
					<nav class="flex items-center gap-4 text-sm text-stone-600">
						<a href={resolve(toPublicPath('/dashboard') as AppRouteId)}>Sites</a>
						<a href={resolve(toPublicPath('/dashboard/organizations') as AppRouteId)}
							>Organizations</a
						>
					</nav>
				</div>
				<div class="flex items-center gap-3 text-sm text-stone-600">
					<span>{data.currentUser.displayName ?? data.currentUser.primaryEmail}</span>
					{#if clerkContext.clerk && clerkContext.isClerkLoaded}
						<div
							{@attach (element) => {
								clerkContext.clerk?.mountUserButton(element);
							}}
						></div>
					{/if}
				</div>
			</div>
		</header>

		<main class="mx-auto max-w-6xl px-6 py-8">{@render children()}</main>
	</div>
</ConvexWrapper>
