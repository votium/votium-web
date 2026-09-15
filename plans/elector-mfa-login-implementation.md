# Elector MFA Login — Implementation Plan

## 1. Objective

Complete the elector login at `/login` so it performs real credential
authentication, transitions to an MFA verification step within the same route,
persists the session through the existing auth store, and redirects successful
electors to the elector landing page (`/portal`) — matching the quality,
interaction, and accessibility level of the management login while keeping the
elector portal's visual identity (Design System §17).

Confirmed with the user:

- The elector identifier is **email-only** (same as management) — no schema/DTO change.
- The elector flow uses **dedicated endpoints** (contracts below, treated as
  source of truth).
- MFA code format: **6-digit numeric by email**; **resend supported** — shared
  validation/countdown/resend logic applies.
- **Terminology**: the role is `ELECTOR` (not `VOTER`). Renaming the codebase
  from voter → elector is covered by a dedicated plan
  (`plans/voter-to-elector-rename.md`); **that rename must land first or in the
  same effort**, since the backend returns `role: "ELECTOR"` and the shared
  role checks (`roleHome`/`roleLogin`/`AuthGuard`) must match it.

## 1.1 Backend Contract (Elector)

Provided by the user; source of truth. No endpoint names, payloads, or
response shapes below are invented.

**`GET /api/v1/electors/me`** — current elector (used after MFA verification)

```json
200 { "user": { "id": "uuid", "role": "ELECTOR", "name": "Jane Doe", "email": "jane.doe@example.com" } }
401 Authentication is required.
403 Requires elector actor type.
404 Elector not found.
```

**`POST /api/v1/electors/auth/login`**

```json
body: { "email": "juan.garcia@correounivalle.edu.co", "password": "SuperSecret123!" }
200 { "mfaRequired": true, "sessionId": "uuid", "expiresIn": 300, "message": "A verification code has been sent to your registered email." }
400 Invalid request data.
401 Invalid credentials.
```

**`POST /api/v1/electors/auth/mfa/verify`**

```json
body: { "sessionId": "uuid", "code": "483912" }
200 { "accessToken": "jwt-token", "expiresIn": 3600 }
400 Invalid request data or verification code.
401 Invalid or expired session.
```

**`POST /api/v1/electors/auth/mfa/resend`**

```json
body: { "sessionId": "uuid" }
201 { "message": "A new verification code has been sent." }
400 Invalid request data.
401 Invalid or expired session.
```

Notes on the contract:

- The elector `resend` endpoint sends `{ sessionId }` in the body (same shape
  as management's resend; the `sessionId` is the uuid returned by login).
  Confirmed with the backend — a bodyless call was initially documented but
  rejected, so the payload is required.
- `expiresIn: 300` from login equals the existing `MFA_CODE_TTL_SECONDS`.
  `expiresIn: 3600` from verify is the access-token TTL and is currently not
  surfaced by the flow (no change needed).
- `GET /api/v1/electors/me` is a **separate current-user endpoint** (not the
  shared `/api/v1/users/me`), so the flow needs an elector-specific "me" call.

### Prerequisite from the rename plan

The shared role type and constants must expose `ELECTOR`:
`UserRole = 'ADMINISTRATOR' | 'AUDITOR' | 'ELECTOR'` and
`USER_ROLES.ELECTOR = 'ELECTOR'`, with `roleHome`/`roleLogin`/`AuthGuard`
matching it. Without this, the elector `/me` response (`role: "ELECTOR"`) would
fail the role checks and mis-route the redirect.

## 2. Current Implementation

**Route** — `ROUTES.public.electorLogin` (`/login`) registered in
`src/routes/index.tsx` wrapped in `PublicOnlyGuard`, lazy-loaded
`ElectorLoginPage`. Recovery route `ROUTES.public.electorRecover`
(`/login/recover`) exists with a page. Redirect target
`ROUTES.protected.elector.index` (`/portal`) exists; `roleHome(ELECTOR)`
returns it.

**Existing elector page** — `src/pages/auth/ElectorLoginPage.tsx` renders
`CenteredPage` with an `h1`, subtitle, the shared `LoginForm`, a recovery link
(correct elector route) and a management link. `handleCredentials` is a no-op
(`return`) — **no API call, no MFA**.

**What already works, reused as-is:**

- Form UI + validation: `LoginForm` (RHF + `loginSchema`, email + password,
  `required`, `applyServerErrors`, `useAsyncAction` double-submit guard,
  loading state).
- Public routing, skip-to-main, layout landmarks, `usePage` title/focus.
- Recovery navigation to `ElectorRecoverPage`.

**What is incomplete:**

- Credential submission performs no request → MFA never starts.
- No MFA state/transition, no pending-MFA persistence for the elector flow.
- No elector auth service/endpoint constants (only `managementLogin` exists).
- `MfaVerification` calls the management-version services directly
  (`verifyMfa`, `resendMfaCode`, `getCurrentUser`) → blocked for the elector
  endpoints.
- Flat `CenteredPage` (no card/branding) vs the management `AuthShell` — visually
  generic and not differentiated.
- No focus-return handling for the credentials → MFA → credentials transition.

## 3. Management Login Reference

**Reuse from the management login (no duplication):**

- `LoginForm` — identical credential form (email confirmed for elector).
- `MfaVerification` — entire MFA component (6-digit validation via
  `mfaCodeSchema`, `useAsyncAction` guard, error classification/expiry,
  resend + cooldown, expiry `Note`, heading focus on mount) reused with
  injected elector service functions.
- `AuthShell` — brand lockup, badge, white card surface, link slot.
- Page orchestration pattern in `ManagementLoginPage`: lazy `mfa` state seeded
  from session storage, `handleCredentials` → service → `notify.success` →
  `writeSession` → `setMfa`, `handleBack` → remove + reset, focus-return effect.
- Session handling: `useAuthStore.setAuth`, `SessionRestorer`,
  `roleHome(user.role)`, MFA-session-storage mechanics.
- Error handling: `normalizeError`/`buildError`, `applyServerErrors`,
  `classifyMfaError` inside `MfaVerification`.

**Remains elector-specific:**

- Elector endpoints/service functions (below), elector MFA session key,
  badge/icon/copy ("Portal electoral"), recovery + "go to management" links.
  No new components are required.

## 4. Functional Gaps and Required Changes

- **Credentials**: wire `handleCredentials` in `ElectorLoginPage` to
  `electorLogin(credentials)` (email-only) → `POST /electors/auth/login`.
  Returns `MfaPending` (`{ sessionId, expiresIn, message }`). If the response
  lacks `mfaRequired`, throw a proper `ApiError` via `buildError` (avoid the
  plain-`Error` → "network" mislabel already corrected for management).
  401 → `INVALID_CREDENTIALS`; 400 → field errors via `applyServerErrors`.
- **MFA state**: add `mfa` state seeded from `ELECTOR_MFA_SESSION_KEY` on the
  elector page; swap to `MfaVerification` within the same route (no new route).
- **MFA integration**: `MfaVerification` accepts optional `verifyFn` /
  `resendFn` / `meFn` props defaulting to the management functions, so the
  elector page passes the elector-endpoint functions. Keeps one shared
  component.
- **MFA verify**: `electorVerifyMfa({ sessionId, code })` → `POST
/electors/auth/mfa/verify` → `accessToken`. 400 (invalid code) and 401
  (invalid/expired session) map through the existing `classifyMfaError`
  (401/`SESSION_EXPIRED` group → expired → return to credentials).
- **MFA resend**: `electorResendMfaCode(sessionId)` → `POST /electors/auth/mfa/resend`
  with `{ sessionId }` in the body (uuid from login; same shape as management); reuse the existing resend + cooldown +
  expiry handling in `MfaVerification`. On `401` treat as expired session.
- **Error handling**: reuse `applyServerErrors` (credential) and the existing
  error classification (MFA). Network/timeout/5xx follow the normalized
  `ERROR_MESSAGES`; never show raw error strings or secrets.
- **Loading / double-submit**: already handled by `useAsyncAction` in both
  `LoginForm` and `MfaVerification`; nothing new needed.
- **Session**: after successful verification the component performs
  `removeSession(ELECTOR_MFA_SESSION_KEY)`, `setAuth(user, token)` via the
  existing store, and `navigate(roleHome(user.role))` → `/portal` for electors.
  The role comes from `GET /electors/me` (`role: "ELECTOR"`). Pending-MFA uses
  a separate key to avoid colliding with a management pending MFA in the same
  tab.
- **Current user**: `electorGetCurrentUser()` → `GET /electors/me`, mapping the
  `{ user }` body with the existing `toAuthUser` mapper (returns `null` on any
  failure, same pattern as the shared `getCurrentUser`). 403/404 treated as
  "not an elector session" → `null`.
- **Session restoration after reload**: the app-level `SessionRestorer`
  currently calls the shared `getCurrentUser()` (`GET /api/v1/users/me`). The
  contract's `GET /electors/me` returning `403 Requires elector actor type`
  means the shared endpoint is not valid for elector sessions, so restoration
  must be **role-aware**: read the persisted user role from `AUTH_SESSION_KEY`
  and call `electorGetCurrentUser()` when `role === 'ELECTOR'`, otherwise the
  existing `getCurrentUser()`. Without this, an elector reload is not
  validated against the elector endpoint (it falls back to the stored session
  or leaves `status` unresolved).
- **Redirect**: `roleHome(USER_ROLES.ELECTOR)` → `/portal` (never `/management`).
  A residual role mismatch is guarded downstream by the elector layout's
  `AuthGuard` (`allowedRoles=['ELECTOR']`).
- **Password recovery**: already correctly navigates to
  `ROUTES.public.electorRecover`; keep (no recovery implementation in scope).

**Shared a11y fix (benefits both portals):** move focus to the first invalid
field on failed submit in `LoginForm` and `MfaVerification` (Design System
§20.8). Currently neither does this.

## 5. UI and UX Strategy

- Replace the flat `CenteredPage` composition with `AuthShell`: logo lockup,
  `Badge` "Portal electoral" with an elector-facing icon (e.g. lucide `Vote`),
  white rounded card on `neutral-50`, full-width controls, `max-w-md` centered.
- Add an optional `icon` prop to `AuthShell` for the badge (default `ShieldCheck`
  keeps management unchanged).
- Keep the elector portal's lower-density feel per §17: same tokens/components,
  clear plain-language copy in the subtitle and MFA `Note` ("Te enviamos un
  código de 6 dígitos a tu correo"). No decorative extras, no new visual language.
- MFA step reuses the existing "Paso 2 de 2" indicator, expiry `Note`, verify +
  resend buttons, and back link — already aligned with the management quality.
- Links: "Recuperar contraseña" (text, → electorRecover) and "Ir al portal de
  gestión" (outline, → managementLogin).

## 6. Accessibility and Responsive Requirements

Findings specific to the elector login:

- **Focus on return from MFA**: mirror `ManagementLoginPage` — give the elector
  `h1` an `id` + `tabIndex={-1}` and focus it only when returning from the MFA
  step (`wasOnMfa` ref pattern), never on initial page load (§20.8).
- **Focus on validation failure**: add first-invalid-field focus to the shared
  `LoginForm` and `MfaVerification` (§20.8).
- Everything else is inherited from the shared management components and already
  compliant: labels via `Field` (`htmlFor`), `aria-invalid`, `aria-describedby`,
  errors as `role="alert"`, loading as `role="status"`/`aria-busy`, single `h1`,
  `main` landmark + skip link, visible `ring-primary-500` focus, AA contrast
  tokens, 44 px targets (inputs/buttons `h-11`).
- **Responsive**: reuse `CenteredPage`/`AuthShell` (`w-full max-w-md`, `px-4
py-10`); inputs and both MFA buttons stack full-width on mobile; no fixed
  widths; touch targets ≥ 44 px. No changes needed beyond what is inherited.

## 7. File-by-File Implementation Plan

> File paths below use the post-rename names (see
> `plans/voter-to-elector-rename.md`).

| File                                              | Action | Purpose / responsibility                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`                  | modify | Add `API_ENDPOINTS.electorAuth = { login: '/api/v1/electors/auth/login', mfaVerify: '/api/v1/electors/auth/mfa/verify', mfaResend: '/api/v1/electors/auth/mfa/resend', me: '/api/v1/electors/me' }` and `ELECTOR_MFA_SESSION_KEY` location note (key constant lives in `sessionStorage.ts`).                                                                                                                                                                                                       |
| `src/shared/lib/sessionStorage.ts`                | modify | Add `ELECTOR_MFA_SESSION_KEY = 'votium.elector.mfa'`.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/modules/auth/services/elector.service.ts`    | create | `electorLogin(credentials): Promise<MfaPending>` (POST elector login; proper `ApiError` on missing `mfaRequired`), `electorVerifyMfa({sessionId, code}): Promise<string>` (→ `accessToken`), `electorResendMfaCode(sessionId): Promise<string\|null>` (POST resend with `{ sessionId }` body, → `message`), `electorGetCurrentUser(): Promise<AuthUser\|null>` (GET elector `/me` → `toAuthUser`; `null` on failure). Reuse `buildError`/`normalizeError` and `MfaPending` from `auth.service.ts`. |
| `src/modules/auth/services/index.ts`              | modify | Re-export the elector service functions.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/modules/auth/index.ts`                       | modify | Export `electorLogin`, `electorVerifyMfa`, `electorResendMfaCode`, `electorGetCurrentUser`.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/modules/auth/components/MfaVerification.tsx` | modify | Add optional `verifyFn`/`resendFn`/`meFn` props (default to management functions); use them instead of the hardcoded imports; add focus-on-first-invalid on submit.                                                                                                                                                                                                                                                                                                                                |
| `src/modules/auth/components/LoginForm.tsx`       | modify | Add focus-on-first-invalid on failed submit (shared improvement).                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/shared/components/auth/AuthShell.tsx`        | modify | Add optional `icon` prop for the badge (default `ShieldCheck`).                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/pages/auth/ElectorLoginPage.tsx`             | modify | Adopt `AuthShell` ("Portal electoral", elector icon); add `mfa` state seeded from `ELECTOR_MFA_SESSION_KEY`; `handleCredentials` → `electorLogin` + `notify.success` + `writeSession` + `setMfa`; render `MfaVerification` with elector `verifyFn`/`resendFn`/`meFn`; `handleBack`/`onExpired` clear the elector key and reset; focus-return effect on the elector `h1`.                                                                                                                           |
| `src/shared/components/auth/SessionRestorer.tsx`  | modify | Make restoration role-aware: if the persisted session's `user.role` is `ELECTOR`, restore via `electorGetCurrentUser()`; otherwise keep calling `getCurrentUser()`. Declines a pending `MFA`-only session (no `user` stored) as today.                                                                                                                                                                                                                                                             |

## 8. Implementation Order

1. Apply the **voter → elector rename** (`plans/voter-to-elector-rename.md`);
   add `ELECTOR` to the role type/constants.
2. Constants + session key + `elector.service.ts` (per the contract above).
3. `MfaVerification` dependency injection (no behavior change for management).
4. Focus-on-first-invalid in `LoginForm` + `MfaVerification` (shared).
5. `AuthShell` badge `icon` prop.
6. `ElectorLoginPage` rework (shell, MFA state, elector services, focus-return).
7. Verify (below).

## 9. Validation

- `npm run format && npm run lint && npm run build` must pass.
- Manual flow: valid credentials → MFA step in the same route (no URL change);
  reload keeps the pending MFA step; wrong code → inline error; resend shows
  cooldown and a new-code note; expired code → generic message + return to
  credentials; valid code → session stored (`role: "ELECTOR"`) and redirect to
  `/portal`; page reload keeps the authenticated session, logout returns to
  `/login`; recovery link → `/login/recover`; management link → `/management/login`;
  an elector never lands in `/management`.
- Verify the elector `/me` response (`role: "ELECTOR"`) passes
  `roleHome`/`AuthGuard` after the rename.
- Run the 10-point checklist in `docs/DESIGN_SYSTEM.md` §20.15 (the shared
  components already carry most items; verify the new focus-return behavior).

## Open Points

- **Resend payload** (resolved): `POST /electors/auth/mfa/resend` is confirmed
  to require `{ sessionId }` in the body (uuid from login); the elector resend
  service sends it, same shape as management.
- **`ELECTOR_MFA_SESSION_KEY`**: new key avoids cross-portal collisions with the
  management pending MFA; no shared-key migration needed since the elector flow
  never wrote the old key (the previous voter page was a no-op).
- **Access-token TTL** (`expiresIn: 3600`): not surfaced by the current flow;
  out of scope unless session-expiry UX is requested.
