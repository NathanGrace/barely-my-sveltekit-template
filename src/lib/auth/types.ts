import type { Id } from '../../convex/_generated/dataModel';

export type AuthProvider = 'clerk' | 'workos';

export type NormalizedIdentity = {
	provider: AuthProvider;
	providerUserId: string;
	email: string;
	name?: string;
	avatarUrl?: string;
	providerOrgId?: string;
};

export type CanonicalUser = {
	id: Id<'users'>;
	primaryEmail: string;
	displayName: string | null;
	avatarUrl: string | null;
	status: 'active' | 'invited' | 'disabled';
	createdAtMs: number;
	updatedAtMs: number;
};

export type AuthContext = {
	identity: NormalizedIdentity | null;
	user: CanonicalUser | null;
	isAuthenticated: boolean;
};
