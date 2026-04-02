import { browser } from '$app/environment';
import { env as publicEnv } from '$env/dynamic/public';
import { Clerk } from '@clerk/clerk-js';
import { ui } from '@clerk/ui';
import { createContext, onMount } from 'svelte';

type ClerkInstance = Clerk;
type EmittedOrganization = NonNullable<
	Parameters<Parameters<ClerkInstance['addListener']>[0]>[0]['organization']
>;
type EmittedUser = NonNullable<Parameters<Parameters<ClerkInstance['addListener']>[0]>[0]['user']>;
type EmittedSession = NonNullable<
	Parameters<Parameters<ClerkInstance['addListener']>[0]>[0]['session']
>;

class ClerkStore {
	isClerkLoaded = $state(false);
	clerk = $state<ClerkInstance | null>(null);
	currentOrganization = $state<EmittedOrganization | null>(null);
	currentSession = $state<EmittedSession | null>(null);
	currentUser = $state<EmittedUser | null>(null);

	constructor() {
		if (!browser) {
			return;
		}

		onMount(() => {
			const publishableKey = publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY;

			if (!publishableKey) {
				throw new Error('PUBLIC_CLERK_PUBLISHABLE_KEY is required');
			}

			const clerk = new Clerk(publishableKey);
			this.clerk = clerk;

			const cleanup = clerk.addListener((emission) => {
				this.currentOrganization = emission.organization ?? null;
				this.currentSession = emission.session ?? null;
				this.currentUser = emission.user ?? null;
			});

			void clerk
				.load({
					ui,
					afterSignOutUrl: '/',
					signInForceRedirectUrl: '/dashboard',
					signUpForceRedirectUrl: '/dashboard'
				})
				.catch((error) => {
					console.error('Error loading Clerk', error);
				})
				.finally(() => {
					this.isClerkLoaded = true;
				});

			return () => {
				cleanup();
			};
		});
	}
}

const [internalGetClerkContext, setInternalGetClerkContext] = createContext<ClerkStore>();

export function getClerkContext() {
	const clerkContext = internalGetClerkContext();

	if (!clerkContext) {
		throw new Error('Clerk context not found');
	}

	return clerkContext;
}

export function setClerkContext() {
	const clerkContext = new ClerkStore();
	setInternalGetClerkContext(clerkContext);
	return clerkContext;
}
