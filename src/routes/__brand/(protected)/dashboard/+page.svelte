<script lang="ts">
	import { api } from '../../../../convex/_generated/api';
	import type { Id } from '../../../../convex/_generated/dataModel';
	import { getClerkContext } from '$lib/stores/clerk.svelte';
	import { useConvexClient, useQuery } from 'convex-svelte';

	const { data } = $props();
	const clerkContext = getClerkContext();
	const client = useConvexClient();

	const isReady = $derived(clerkContext.isClerkLoaded && !!clerkContext.currentSession);
	const sitesQuery = useQuery(api.authed.sites.listSites, () => (isReady ? {} : 'skip'));
	const organizationsQuery = useQuery(api.authed.organizations.listOrganizations, () =>
		isReady ? {} : 'skip'
	);

	let name = $state('');
	let hostname = $state('');
	let ownerType = $state<'user' | 'organization'>('user');
	let organizationId = $state<Id<'organizations'> | ''>('');
	let createError = $state('');
	let isCreating = $state(false);

	async function createSite(event: SubmitEvent) {
		event.preventDefault();
		createError = '';
		isCreating = true;

		try {
			await client.mutation(api.authed.sites.createSite, {
				name,
				hostname,
				ownerType,
				organizationId: ownerType === 'organization' && organizationId ? organizationId : undefined
			});

			name = '';
			hostname = '';
			organizationId = '';
		} catch (error) {
			createError = error instanceof Error ? error.message : 'Unable to create site';
		} finally {
			isCreating = false;
		}
	}
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
	<section class="space-y-4">
		<div class="rounded-xl border border-stone-200 bg-white p-5">
			<h1 class="text-xl font-semibold tracking-tight">Sites</h1>
			<p class="mt-1 text-sm text-stone-500">
				Create user-owned or organization-owned sites. Public domains stay outside auth.
			</p>
		</div>

		<div class="rounded-xl border border-stone-200 bg-white p-5">
			{#if !sitesQuery.data}
				<p class="text-sm text-stone-500">Loading sites...</p>
			{:else if sitesQuery.data.length === 0}
				<p class="text-sm text-stone-500">No sites yet.</p>
			{:else}
				<ul class="space-y-3">
					{#each sitesQuery.data as site (site.id)}
						<li class="rounded-lg border border-stone-200 bg-stone-50 p-4">
							<div class="flex items-start justify-between gap-4">
								<div>
									<h2 class="font-medium">{site.name}</h2>
									<p class="mt-1 text-sm text-stone-500">
										Owned by {site.owner?.name ?? 'Unknown'} ({site.ownerType})
									</p>
								</div>
								<div class="text-right text-sm text-stone-500">
									{#each site.domains as domain (domain.id)}
										<div>{domain.hostname}{domain.isPrimary ? ' (primary)' : ''}</div>
									{/each}
								</div>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>

	<aside class="rounded-xl border border-stone-200 bg-white p-5">
		<h2 class="text-lg font-semibold tracking-tight">Create site</h2>
		<p class="mt-1 text-sm text-stone-500">
			Try a hostname like `demo.localhost` for the public site route tree.
		</p>

		<form class="mt-4 space-y-4" onsubmit={createSite}>
			<div>
				<label class="mb-1 block text-sm font-medium text-stone-700" for="site-name">Name</label>
				<input
					id="site-name"
					bind:value={name}
					required
					class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label class="mb-1 block text-sm font-medium text-stone-700" for="site-hostname"
					>Hostname</label
				>
				<input
					id="site-hostname"
					bind:value={hostname}
					required
					placeholder="demo.localhost"
					class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label class="mb-1 block text-sm font-medium text-stone-700" for="owner-type">Owner</label>
				<select
					id="owner-type"
					bind:value={ownerType}
					class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
				>
					<option value="user">Personal</option>
					<option value="organization">Organization</option>
				</select>
			</div>

			{#if ownerType === 'organization'}
				<div>
					<label class="mb-1 block text-sm font-medium text-stone-700" for="organization-id"
						>Organization</label
					>
					<select
						id="organization-id"
						bind:value={organizationId}
						required={ownerType === 'organization'}
						class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
					>
						<option value="">Select organization</option>
						{#each organizationsQuery.data ?? [] as organization (organization.id)}
							<option value={organization.id}>{organization.name}</option>
						{/each}
					</select>
				</div>
			{/if}

			{#if createError}
				<p class="text-sm text-rose-600">{createError}</p>
			{/if}

			<button
				type="submit"
				disabled={isCreating}
				class="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
			>
				{isCreating ? 'Creating...' : 'Create site'}
			</button>
		</form>

		<div class="mt-6 rounded-lg bg-stone-50 p-4 text-sm text-stone-600">
			<div class="font-medium text-stone-900">Signed in as</div>
			<div class="mt-1">{data.currentUser.displayName ?? data.currentUser.primaryEmail}</div>
		</div>
	</aside>
</div>
