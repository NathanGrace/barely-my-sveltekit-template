<script lang="ts">
	const { data } = $props();
</script>

<main class="min-h-screen bg-stone-950 px-6 py-16 text-stone-50">
	<div class="mx-auto max-w-3xl space-y-6">
		<p class="text-sm font-medium tracking-[0.3em] text-stone-400 uppercase">Public site</p>
		<h1 class="text-4xl font-semibold tracking-tight">{data.site.name}</h1>
		<p class="text-lg text-stone-300">
			This route tree stays unauthenticated. It is resolved from the canonical `sites` and `domains`
			tables, not from the auth provider.
		</p>
		<div class="rounded-xl border border-stone-800 bg-stone-900/70 p-5 text-sm text-stone-300">
			<div><span class="font-medium text-stone-100">Hostname:</span> {data.site.hostname}</div>
			<div class="mt-2">
				<span class="font-medium text-stone-100">Owner:</span>
				{data.site.owner.name}
				{#if data.site.owner.type === 'organization'}({data.site.owner.slug}){/if}
			</div>
		</div>
	</div>
</main>
