<script lang="ts">
	const { data } = $props();
</script>

<div class="flex min-h-screen items-center justify-center bg-stone-100 p-6">
	<div class="w-full max-w-md rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
		<h1 class="text-xl font-semibold tracking-tight text-stone-900">Could not accept invitation</h1>
		<p class="mt-3 text-sm text-stone-600">{data.errorMessage ?? 'Unknown invitation error'}</p>
	</div>
</div>
