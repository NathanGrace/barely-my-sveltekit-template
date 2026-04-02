# my sveltekit template

This template now mirrors the target shape for a future Clerk-based `grace-codex` setup.

Core traits:

- SvelteKit + Tailwind + Convex + Effect v4
- Clerk for current auth
- app-owned canonical `users`, `authAccounts`, `organizations`, `memberships`, `sites`, `domains`, `invitations`
- server-protected `/dashboard`
- multi-host routing split between brand/app routes and public site routes
- provider-specific auth logic kept at the edge so WorkOS can be added later

Route shape:

- `__brand/(marketing)` public brand pages
- `__brand/(auth)` Clerk sign-in/sign-up
- `__brand/(protected)/dashboard` protected SaaS/admin area
- `__client-site` unauthenticated public site tree

Auth model:

- Clerk proves identity
- Convex stores the canonical app user/org/member model
- app data never uses Clerk ids as foreign keys
- org permissions come from app DB memberships, not Clerk Organizations

Invitation model:

- invitations are app-owned
- invite links work now
- email delivery can be added later, e.g. via a Resend Convex component

Local hostnames:

- use `localhost` or `app.localhost` for the brand/auth/dashboard side
- create a site with a hostname like `demo.localhost` to test the public site tree

Environment variables are listed in `.env.example`.
