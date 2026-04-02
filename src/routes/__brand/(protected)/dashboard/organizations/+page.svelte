<script lang="ts">
	import { api } from '../../../../../convex/_generated/api';
	import type { Id } from '../../../../../convex/_generated/dataModel';
	import { getClerkContext } from '$lib/stores/clerk.svelte';
	import { toPublicPath } from '$lib/routing/public-paths';
	import { useConvexClient, useQuery } from 'convex-svelte';

	type AssignableRole = 'admin' | 'editor' | 'viewer';

	const clerkContext = getClerkContext();
	const client = useConvexClient();
	const isReady = $derived(clerkContext.isClerkLoaded && !!clerkContext.currentSession);

	const organizationsQuery = useQuery(api.authed.organizations.listOrganizations, () =>
		isReady ? {} : 'skip'
	);
	const activeOrganizationQuery = useQuery(api.authed.organizations.getActiveOrganization, () =>
		isReady ? {} : 'skip'
	);
	const invitationsQuery = useQuery(api.authed.organizations.listInvitations, () =>
		isReady ? {} : 'skip'
	);
	const roleQuery = useQuery(api.authed.organizations.getOrganizationRole, () =>
		isReady ? {} : 'skip'
	);

	const activeOrganization = $derived(activeOrganizationQuery.data);
	const activeRole = $derived(roleQuery.data);
	const canManage = $derived(activeRole === 'owner' || activeRole === 'admin');

	let organizationName = $state('');
	let organizationSlug = $state('');
	let inviteEmail = $state('');
	let inviteRole = $state<AssignableRole>('viewer');
	let inviteLink = $state('');
	let formError = $state('');

	function toSlug(value: string) {
		return value
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-')
			.replace(/^-|-$/g, '');
	}

	async function createOrganization(event: SubmitEvent) {
		event.preventDefault();
		formError = '';

		try {
			await client.mutation(api.authed.organizations.createOrganization, {
				name: organizationName,
				slug: organizationSlug
			});
			organizationName = '';
			organizationSlug = '';
		} catch (error) {
			formError = error instanceof Error ? error.message : 'Unable to create organization';
		}
	}

	async function setActiveOrganization(organizationId: Id<'organizations'>) {
		await client.mutation(api.authed.organizations.setActiveOrganization, { organizationId });
	}

	async function inviteMember(event: SubmitEvent) {
		event.preventDefault();
		formError = '';

		try {
			const result = await client.mutation(api.authed.organizations.inviteMember, {
				email: inviteEmail,
				role: inviteRole,
				organizationId: activeOrganization?.id
			});

			inviteLink = `${window.location.origin}${toPublicPath(`/api/organization/accept-invitation/${result.token}`)}`;
			inviteEmail = '';
			inviteRole = 'viewer';
		} catch (error) {
			formError = error instanceof Error ? error.message : 'Unable to send invitation';
		}
	}

	async function cancelInvitation(invitationId: Id<'invitations'>) {
		await client.mutation(api.authed.organizations.cancelInvitation, { invitationId });
	}

	async function updateMemberRole(membershipId: Id<'memberships'>, role: AssignableRole) {
		await client.mutation(api.authed.organizations.updateMemberRole, {
			membershipId,
			role,
			organizationId: activeOrganization?.id
		});
	}

	async function removeMember(membershipId: Id<'memberships'>) {
		await client.mutation(api.authed.organizations.removeMember, {
			membershipId,
			organizationId: activeOrganization?.id
		});
	}
</script>

<div class="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
	<aside class="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
		<h1 class="text-xl font-semibold tracking-tight">Organizations</h1>
		<p class="text-sm text-stone-500">App-owned orgs, memberships, and invitations.</p>

		<div class="space-y-2">
			{#each organizationsQuery.data ?? [] as organization (organization.id)}
				<button
					type="button"
					class="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm {organization.isActive
						? 'border-stone-900 bg-stone-900 text-white'
						: 'border-stone-200 bg-stone-50 text-stone-700'}"
					onclick={() => setActiveOrganization(organization.id)}
				>
					<span>{organization.name}</span>
					<span class="text-xs uppercase">{organization.role}</span>
				</button>
			{/each}
		</div>

		<form class="space-y-3 border-t border-stone-200 pt-4" onsubmit={createOrganization}>
			<div>
				<label class="mb-1 block text-sm font-medium text-stone-700" for="organization-name"
					>Name</label
				>
				<input
					id="organization-name"
					bind:value={organizationName}
					oninput={(event) => {
						organizationSlug = toSlug((event.currentTarget as HTMLInputElement).value);
					}}
					required
					class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label class="mb-1 block text-sm font-medium text-stone-700" for="organization-slug"
					>Slug</label
				>
				<input
					id="organization-slug"
					bind:value={organizationSlug}
					required
					class="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
				/>
			</div>
			<button
				type="submit"
				class="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white"
			>
				Create organization
			</button>
		</form>
	</aside>

	<section class="space-y-6">
		<div class="rounded-xl border border-stone-200 bg-white p-5">
			<h2 class="text-lg font-semibold tracking-tight">
				{activeOrganization?.name ?? 'No organization selected'}
			</h2>
			{#if activeOrganization}
				<p class="mt-1 text-sm text-stone-500">
					Slug: {activeOrganization.slug} · Your role: {activeRole ?? 'unknown'}
				</p>
			{/if}
		</div>

		<div class="rounded-xl border border-stone-200 bg-white p-5">
			<h3 class="text-base font-semibold">Invite member</h3>
			{#if canManage && activeOrganization}
				<form
					class="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_140px_auto]"
					onsubmit={inviteMember}
				>
					<input
						bind:value={inviteEmail}
						type="email"
						required
						placeholder="teammate@example.com"
						class="rounded-md border border-stone-300 px-3 py-2 text-sm"
					/>
					<select
						bind:value={inviteRole}
						class="rounded-md border border-stone-300 px-3 py-2 text-sm"
					>
						<option value="viewer">viewer</option>
						<option value="editor">editor</option>
						<option value="admin">admin</option>
					</select>
					<button
						type="submit"
						class="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white"
					>
						Create invite
					</button>
				</form>
			{:else}
				<p class="mt-2 text-sm text-stone-500">Only owners and admins can manage invitations.</p>
			{/if}

			{#if inviteLink}
				<div class="mt-4 rounded-lg bg-stone-50 p-4 text-sm text-stone-700">
					<div class="font-medium text-stone-900">Latest invite link</div>
					<div class="mt-2 break-all">{inviteLink}</div>
				</div>
			{/if}

			{#if formError}
				<p class="mt-3 text-sm text-rose-600">{formError}</p>
			{/if}
		</div>

		<div class="rounded-xl border border-stone-200 bg-white p-5">
			<h3 class="text-base font-semibold">Pending invitations</h3>
			{#if !invitationsQuery.data || invitationsQuery.data.length === 0}
				<p class="mt-2 text-sm text-stone-500">No invitations yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each invitationsQuery.data as invitation (invitation.id)}
						<div
							class="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 p-3"
						>
							<div>
								<div class="font-medium">{invitation.email}</div>
								<div class="text-sm text-stone-500">{invitation.role} · {invitation.status}</div>
							</div>
							{#if canManage && invitation.status === 'pending'}
								<button
									class="text-sm text-stone-700 underline"
									onclick={() => cancelInvitation(invitation.id)}
								>
									Revoke
								</button>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<div class="rounded-xl border border-stone-200 bg-white p-5">
			<h3 class="text-base font-semibold">Members</h3>
			{#if !activeOrganization?.members || activeOrganization.members.length === 0}
				<p class="mt-2 text-sm text-stone-500">No members yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each activeOrganization.members as member (member.id)}
						<div
							class="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 p-3"
						>
							<div>
								<div class="font-medium">
									{member.user?.displayName ?? member.user?.primaryEmail ?? 'Unknown member'}
								</div>
								<div class="text-sm text-stone-500">{member.user?.primaryEmail ?? 'No email'}</div>
							</div>
							<div class="flex items-center gap-3">
								{#if canManage && member.role !== 'owner'}
									<select
										value={member.role}
										onchange={(event) =>
											updateMemberRole(
												member.id,
												(event.currentTarget as HTMLSelectElement).value as AssignableRole
											)}
										class="rounded-md border border-stone-300 px-2 py-1 text-sm"
									>
										<option value="viewer">viewer</option>
										<option value="editor">editor</option>
										<option value="admin">admin</option>
									</select>
									<button
										class="text-sm text-stone-700 underline"
										onclick={() => removeMember(member.id)}
									>
										Remove
									</button>
								{:else}
									<span class="text-sm text-stone-500 uppercase">{member.role}</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</section>
</div>
