<script lang="ts">
	import { getClerkContext } from '$lib/stores/clerk.svelte';

	const clerkContext = getClerkContext();
</script>

<div class="flex min-h-screen items-center justify-center bg-stone-100 px-4">
	<div class="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
		<h1 class="mb-4 text-2xl font-semibold tracking-tight text-stone-900">Create account</h1>
		{#if clerkContext.clerk && clerkContext.isClerkLoaded}
			<div
				{@attach (element) => {
					clerkContext.clerk?.mountSignUp(element, {
						signInUrl: '/sign-in',
						forceRedirectUrl: '/dashboard',
						fallbackRedirectUrl: '/dashboard'
					});
				}}
			></div>
		{:else}
			<p class="text-sm text-stone-500">Loading sign-up...</p>
		{/if}
	</div>
</div>
