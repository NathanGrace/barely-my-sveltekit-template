<script lang="ts">
	import { setClerkContext } from '$lib/stores/clerk.svelte';

	const { children } = $props();

	setClerkContext();
</script>

{@render children()}
