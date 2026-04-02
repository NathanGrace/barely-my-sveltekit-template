<script lang="ts">
	import { page } from '$app/stores';
	import { getClerkContext } from '$lib/stores/clerk.svelte';

	const clerkContext = getClerkContext();
	const redirectTo = $derived.by(() => {
		const value = $page.url.searchParams.get('redirectTo');
		return value && value.startsWith('/') ? value : '/dashboard';
	});
</script>

<div class="flex min-h-screen items-center justify-center bg-stone-100 px-4">
	<div class="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
		<h1 class="mb-4 text-2xl font-semibold tracking-tight text-stone-900">Sign in</h1>
		{#if clerkContext.clerk && clerkContext.isClerkLoaded}
			<div
				{@attach (element) => {
					clerkContext.clerk?.mountSignIn(element, {
						signUpUrl: '/sign-up',
						forceRedirectUrl: redirectTo,
						fallbackRedirectUrl: redirectTo
					});
				}}
			></div>
		{:else}
			<p class="text-sm text-stone-500">Loading sign-in...</p>
		{/if}
	</div>
</div>
