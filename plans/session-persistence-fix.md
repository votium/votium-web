# Session Persistence Fix — Votium Web

---

## 1. Overview

### Objective

Fix two broken authentication flows:

1. **MFA step lost on refresh.** After sending credentials, reloading on the code screen returns to the login form. Pending MFA state lives only in `useState` (`ManagementLoginPage.tsx:11`).
2. **Session lost on refresh.** The access token is kept only in the in-memory Zustand store, so any reload drops the session. The backend currently does **not** use an HttpOnly session cookie; auth runs via the `Authorization: Bearer` header.

### Decisions

- Persist the **MFA pending session** in `sessionStorage`.
- Persist the **access token + user** in `sessionStorage`.
- `sessionStorage` is cleared when the tab closes, limiting exposure. `localStorage` / Zustand `persist` are **not** used, per the security decision in `plans/session-management-authentication-context.md`.
- **Out of scope:** HttpOnly-cookie session restoration (documented as the long-term option), and the unused `mfaResend` endpoint.

---

## 2. Current Implementation Analysis

- `src/shared/stores/useAuthStore.ts` — `devtools` middleware only; no persistence. `setAuth`/`clearAuth` mutate memory only.
- `src/shared/lib/api/axios.ts:32-38` — request interceptor reads the token from the store; empty after reload.
- `src/shared/components/auth/SessionRestorer.tsx` — calls `getCurrentUser()` (`GET /users/me`); on `null` it runs `clearAuth()`, forcing logout. This is the path that must stop wiping a valid restored session.
- `src/shared/components/auth/MfaVerification.tsx:29-35` — uses a hardcoded `{ id: '', role: 'ADMINISTRATOR' }` placeholder before re-fetching the user via `/me`.
- `src/pages/auth/ManagementLoginPage.tsx:11-16` — `MfaPending` held in `useState`, never persisted.

---

## 3. Implementation Plan

### 3.1 Shared storage helper (new)

Create `src/shared/lib/sessionStorage.ts`:

- Typed, safe wrapper with `get<T>(key)`, `set(key, value)`, `remove(key)`.
- JSON serialize/parse wrapped in `try/catch`; no-op when `window` is unavailable or storage throws.

Keys (centralized):

```ts
AUTH_SESSION_KEY = 'votium.auth'
MFA_SESSION_KEY = 'votium.mfa'
```

### 3.2 Case 2 — persist auth session (token + user)

**`src/shared/stores/useAuthStore.ts`:**

- Hydrate initial state from `sessionStorage[AUTH_SESSION_KEY]` on store creation (restore `user` + `token`).
- When a session is hydrated, initial `status` is `authenticated` (no flash of login).
- `setAuth` → persist `{ user, token }`.
- `clearAuth` → remove the stored session.

**`src/shared/components/auth/SessionRestorer.tsx`:**

- Keep calling `getCurrentUser()` as **revalidation**, but no longer `clearAuth()` when it fails while a hydrated session exists.
- On 401 (interceptor-driven, `auth401.ts` already clears + redirects), the stored session is removed as part of `clearAuth`.

**`src/shared/components/auth/MfaVerification.tsx`:**

- Drop the hardcoded placeholder: use `setAuth(user, token)` with the user returned by `getCurrentUser()`. If `/me` fails, treat it as an error instead of navigating with a fabricated user.

**Unchanged:** the Axios request interceptor already injects the restored token; `handleUnauthorized` redirect + `clearAuth` already cover expiry.

### 3.3 Case 1 — persist MFA pending session

**`src/pages/auth/ManagementLoginPage.tsx`:**

- On mount: read `sessionStorage[MFA_SESSION_KEY]`; if present, `setMfa(parsed)`. This restores the code step after a reload.
- In `handleCredentials`: after `managementLogin` returns `MfaPending`, persist it.

**`src/shared/components/auth/MfaVerification.tsx`:**

- On successful code verification → `remove(MFA_SESSION_KEY)`.
- On "Back to login" (`onBack`) → `remove(MFA_SESSION_KEY)` so the flow starts clean.

---

## 4. Edge Cases & Verification

- Reloading on the MFA code screen keeps the code step; completing it or going back clears the stored MFA session.
- Reloading inside the portal keeps the session (restored token + user; `/me` revalidation failure does not log out).
- A real 401/expiry still redirects to login and clears `sessionStorage`.
- Verify with `npm run format && npm run lint && npm run build`, then manual checks of both flows.

---

## 5. Future Work (not in this plan)

- Migrate to HttpOnly session/refresh cookies once the backend supports them (already recommended in `plans/session-management-authentication-context.md`).
- Add a "Resend code" action using the existing `mfaResend` endpoint.
