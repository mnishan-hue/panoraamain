---
name: Clerk auth pattern for Panoraa
description: How to make authenticated API calls from the Vite frontend to the Express API server in the Replit proxy setup.
---

## Rule

Never use plain `fetch(..., { credentials: "include" })` alone to call protected API routes.
Always use the `useAuthFetch` hook (at `artifacts/panoraa/src/hooks/useAuthFetch.ts`) which adds a `Authorization: Bearer <token>` header using `getToken()` from Clerk's `useAuth` hook.

**Why:** In Replit's multi-artifact proxy setup, Clerk's `__session` cookie is scoped to the frontend domain and is not forwarded to the API server at `/api`. The `@clerk/express` `requireAuth` middleware on the API side can authenticate via Bearer token even when the cookie isn't present.

**How to apply:**
- Components making one-off fetch calls: `const authFetch = useAuthFetch(); authFetch(url, options)`
- React Query hooks: use `authedFetch(url, getToken, options)` where `getToken` comes from `const { getToken } = useAuth()`
- Never pass `credentials: "include"` alone without also passing the token

## Files using this pattern
- `hooks/useAuthFetch.ts` — the central utility
- `hooks/useSubscription.ts` — uses `authedFetch` with `getToken`
- `hooks/useUserProfile.ts` — uses `authedFetch` with `getToken`
- `pages/onboarding.tsx`, `pages/dashboard.tsx`, `pages/account.tsx`, `pages/pricing.tsx` — use `useAuthFetch` hook
