# Admin / Auditor MFA Login — Validation and Improvement Plan

## 1. Objective and Scope

Reviewed the shared administrator/auditor login flow (`/management/login`):
credential submission, MFA transition, MFA verification, session/role
integration, redirects, recovery navigation, reusable component usage,
security, accessibility, responsive behavior, and visual quality.

This plan validates the current implementation against the expected
behavior and defines concrete corrections. **No code is changed by this
plan.** The MFA flow stays in the same route (`ManagementLoginPage`
swaps state to the MFA step; no separate MFA route exists).

Authoritative decisions confirmed with the user:

- Login identifier stays **email-only** (matches `LoginRequestDTO`).
- MFA code format: **6-digit numeric**.
- A **"Resend code"** action using the existing `/api/v1/auth/mfa/resend`
  endpoint will be added.
- Expired MFA: **generic error + return to login**.

## 2. Current Implementation Findings

### Correctly implemented

- **Credential login**: `LoginForm` → `managementLogin` →
  `POST /api/v1/auth/login` (`src/modules/auth/services/auth.service.ts:21`).
- **Client validation**: RHF + Zod (`loginSchema`): email format + required,
  password required (`src/modules/auth/schemas/login.schema.ts`). Validates
  before submission.
- **Credential errors**: normalized `ApiError`; `applyServerErrors` maps
  server field errors to inputs and falls back to a root `Alert`
  (`src/modules/auth/components/LoginForm.tsx:42-44`). Raw messages are gated
  by `SAFE_ERROR_CODES`.
- **MFA in same route**: `ManagementLoginPage` holds `mfa` state and renders
  `MfaVerification` in place (no navigation to another route).
- **MFA pending persistence**: `MFA_SESSION_KEY` in `sessionStorage`
  survives reloads (`ManagementLoginPage.tsx:19-21`).
- **Session/token**: `useAuthStore` persists `{ user, token }` under
  `AUTH_SESSION_KEY`; Axios request interceptor attaches the Bearer token;
  `SessionRestorer` restores via `GET /users/me`.
- **Role after MFA**: real user is fetched via `getCurrentUser(token)` and
  stored with role; no hardcoded user (previous issue fixed).
- **Redirect**: `roleHome(user.role)` → `/management` for admin/auditor
  (`MfaVerification.tsx:44`).
- **Role handling downstream**: `ManagementLayout` `AuthGuard`
  (`allowedRoles=['ADMINISTRATOR','AUDITOR']`); sidebar hides Settings for
  auditors.
- **Recovery navigation**: "Recover it" links to `ROUTES.public.managementRecover`
  (`/management/login/recover`), a registered route with a page.
- **Double submit (credentials)**: `useAsyncAction` guards with a
  synchronous `loadingRef`; button disabled while loading.
- **Security**: no passwords/codes/tokens logged; dev warning only logs
  type/status/code (no secrets); 401 handling excludes auth endpoints.
- **Accessibility (base)**: labels via `Field` (`htmlFor`),
  `aria-invalid`/`aria-describedby`, errors as `role="alert"`, single `h1`,
  focus moved to MFA heading on mount, visible focus rings, `lucide-react`
  icons, `prefers-reduced-motion` respected.
- **Responsive**: `CenteredPage` (`max-w-md`, `px-4 py-10`) scales on all
  breakpoints; inputs/buttons full width.

### Partial or needs improvement

- **MFA code validation missing**: the `required` attribute is bypassed by
  `noValidate` + manual submit; no 6-digit format/length check; empty or
  malformed codes are submitted (`MfaVerification.tsx:62-74`).
- **MFA double-submit not guarded**: `MfaVerification` uses manual
  `loading` state (no `loadingRef` guard), unlike `LoginForm`. A rapid
  second Enter/click can fire a duplicate `verifyMfa`.
- **Error conflation in MFA**: `catch` collapses _every_ failure into
  "Invalid or expired code" — network/server errors are mislabeled; an
  expired `sessionId` does not reset the flow to credentials.
- **No resend action**: `API_ENDPOINTS.auth.mfaResend` exists but is unused;
  a user with a lost/expired code must re-enter credentials.
- **`expiresIn` ignored**: received from backend but never surfaced (no hint
  of code expiry).
- **Layer violation**: `MfaVerification` (and `SessionRestorer`) live in
  `shared/components/auth` but import from `@/modules/auth`, violating the
  `shared/` must-not-import-`modules/` rule (`docs/ARCHITECTURE.md` §Layer
  Architecture). `MfaVerification` is auth-feature UI and belongs under
  `modules/auth`.
- **Misleading error for a non-MFA response**: `managementLogin` throws a
  plain `Error` when `mfaRequired` is falsy; `normalizeError` turns any
  plain error into a "network" message (`auth.service.ts:25-27`).
- **Minimal a11y gaps**: login inputs do not pass `required`, so
  `aria-required`/asterisks are missing (semantics only — validation still
  works); returning from MFA "Back to login" does not move focus.
- **Visual design**: flat `neutral-50` page, no brand/lockup, no card
  surface, no portal identity, no MFA-step transition guidance. Barely
  distinguishable from the voter login.

### Missing

- MFA code format/length validation (confirmed: 6-digit numeric).
- Resend-code flow with cooldown.
- Distinct, user-understandable handling for expired MFA that returns the
  user to the credential step.
- Polished, role-differentiated management login presentation.

## 3. Requirement Gap Analysis

| Requirement                 | Current state                                                    | Required change                                                      |
| --------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| Credential login (email)    | Implemented correctly                                            | None (email-only confirmed)                                          |
| Form validation             | Email required/format + password required                        | Add `required` prop for `aria-required`                              |
| Incorrect credentials       | Safe, normalized errors via Alert/fields                         | None (backend body gated by `SAFE_ERROR_CODES`)                      |
| Credential → MFA transition | Same route; sessionStorage persisted                             | None; add clearer transition feedback                                |
| MFA code input + validation | Input only; no format/length rules                               | 6-digit numeric validation; `maxLength`; focus on error              |
| MFA errors                  | All failures conflated to one message                            | Distinguish invalid code vs network/expired; reset on expired        |
| Same route                  | Satisfied                                                        | Preserve                                                             |
| Session after MFA           | Correct (`setAuth(user, token)`, persisted)                      | None                                                                 |
| Tokens                      | Bearer via interceptor; storage per architecture                 | None                                                                 |
| Role available after MFA    | Correct (`getCurrentUser` → `AuthUser.role`)                     | None                                                                 |
| Dashboard redirect          | `roleHome(user.role)` → `/management`                            | None                                                                 |
| Authorization support       | `AuthGuard` + sidebar role filtering                             | None in scope                                                        |
| Password recovery           | Link + registered route + page                                   | None in scope (already exists)                                       |
| Double submission           | Credentials guarded; MFA not                                     | Guard MFA with `useAsyncAction`                                      |
| UI components               | `Input`, `PasswordInput`, `Button`, `Alert`, `CenteredPage` used | Add `Note`, `Badge`; move MFA to module; add `AuthShell`             |
| Security (logs/secrets)     | Compliant                                                        | None; keep resend free of secrets                                    |
| Accessibility               | Base compliant                                                   | `aria-required`, focus on validation failure, focus on back-to-login |
| Responsive                  | `max-w-md`, full-width controls                                  | Preserve in `AuthShell` card                                         |
| Visual design               | Flat/generic                                                     | Brand lockup, card surface, portal identity, MFA-step clarity        |

## 4. Form and Authentication Flow Improvements

- **MFA validation (6 digits)**: define
  `mfaCodeSchema = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code from your email')`.
  Move the MFA form to RHF + `zodResolver` (project-standard pattern), so
  `aria-invalid`/`aria-describedby`/`role="alert"` come from the shared
  `Input`.
- **MFA double-submit**: replace the manual `loading` state with
  `useAsyncAction(verifyMfa, …)` to inherit the `loadingRef` guard; keep
  `disabled`/`isLoading`/`loadingText` on the button.
- **MFA error typing**: inspect `ApiError.status`/`.code`:
  - invalid code → generic "Invalid code. Check the email and try again."
  - network/timeout/5xx → the normalized message from `ERROR_MESSAGES`
    (do not label them "invalid code").
  - expired session (`401` / `SESSION_EXPIRED` / `INVALID_SESSION`) →
    generic expired message **and** notify the page to clear the MFA step
    and return to credentials (see §6).
- **Resend code**: add `resendMfaCode(sessionId)` service (POST
  `API_ENDPOINTS.auth.mfaResend`). On success show a `Note` (info,
  `role="status"`): "A new code was sent to your email." Disable the action
  during the request and for a cooldown (`MFA_RESEND_COOLDOWN_MS`, e.g.
  30 s). On failure show an `Alert` (error).
- **Expiry signal**: surface a "code expires soon/expired" hint using the
  already-available `expiresIn` when the remaining time is short (no
  countdown required; a static hint is enough and avoids `aria-live` spam).
- **`managementLogin` non-MFA guard**: replace the plain `throw new Error`
  with a proper `ApiError` (via a small mapper or `buildError`) so the user
  never sees a "network" message for an unexpected login response.
- Keep the existing credential error path and the `SAFE_ERROR_CODES`
  gate.

## 5. Reusable UI Component Integration

- Keep: `Input`, `PasswordInput`, `Button`, `Alert`, `CenteredPage`,
  `useAsyncAction` (already used correctly in `LoginForm`).
- Add in the MFA step: `Note` (info) for "code sent"/"new code sent"
  feedback, `Button` (`variant="ghost"` or a secondary text action for
  resend; keep the `md`/`lg` size for a ≥ 44 px target).
- Add in the shell: `AppLogo`, `Badge` (primary variant) for the
  "Management portal" marker.
- Replace: the bespoke MFA state handling in `MfaVerification`
  (manual `useState`, raw `<form>`) with RHF + shared `Input`/`Button`
  (inherits label/error/`aria` behavior from the shared components, so
  consumers do not re-implement a11y).
- Avoid duplicating: no new local input/button/alert components in the
  auth feature.

## 6. Password Recovery Navigation

Verified: the "Recover it" link exists on `ManagementLoginPage` and points
to `ROUTES.public.managementRecover` (`/management/login/recover`), which is
registered in `src/routes/index.tsx:150` with a working page. **No change
required** and none is proposed (recovery implementation is out of scope).
The link must keep a ≥ 24 px target and visible focus; ensure the `AuthShell`
refactor preserves it.

## 7. Visual and UX Improvement Strategy

All styles use existing Design System tokens only (`src/index.css`), with
the single-`h1`, WCAG AA and 44 px target rules of `docs/DESIGN_SYSTEM.md`.

- **Shell (`AuthShell`)**: wrap the login in a white card surface
  (`bg-white`, `rounded-lg`, `border-neutral-200` border, optional
  `shadow-sm`) on the existing `neutral-50` page; `max-w-md` centered.
  Brand lockup: `AppLogo` (h-10) above the card. An `h1` stays the first
  heading; a `Badge` (primary) reads "Administrators & auditors" or
  "Management portal" to differentiate from the voter login identity.
- **Hierarchy/spacing**: keep the 4 px spacing scale; place logo → badge →
  `h1` → subtitle → form with clear gaps (`gap-`/`space-y-` tokens).
  Subtitle explains the two-step flow.
- **Credential state**: leading icons in the inputs (`lucide-react`:
  `Mail`, `Lock`) via the existing `Input` `leadingIcon` support; primary
  submit button full width, `md`/`lg` size.
- **MFA state**: visually explicit step transition — badge/step label
  ("Step 2 of 2 — One-time code"), `Note` (info) describing that a code was
  sent and stating the email destination when safely available from the
  backend `message` (do not echo the code), the 6-digit `Input`
  (`inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength=6`),
  verify button, resend action with cooldown, and "Back to login" text
  action.
- **Differentiation from voter login**: voter login keeps its current plain
  identity; the management login gets the badge + card + MFA step treatment.
  Both share brand, typography, tokens, and base components (one design
  system, two contexts — `DESIGN_SYSTEM.md` §18).
- **Responsive**: card remains `w-full max-w-md` with `px-4 py-10`; buttons
  and inputs full width on mobile; spacing collapses gracefully; no fixed
  widths.

## 8. Accessibility and Security Improvements

Concrete items found during analysis:

- `aria-required` missing on login and MFA inputs → pass `required` through
  the shared `Input`/`PasswordInput` (also renders the asterisk).
- Empty/malformed MFA submissions reach the backend → block with client
  validation; move focus to the first (only) invalid field on failed submit
  (per `DESIGN_SYSTEM.md` §20.8).
- MFA error conflated → announce the real category (`role="alert"`),
  keeping messages safe (no raw backend strings outside `SAFE_ERROR_CODES`).
- Focus is not restored when returning from MFA "Back to login" → move focus
  to the email input (or the login `h1`) after resetting to the credential
  step.
- MFA loading/unloading: button `aria-busy`/disabled covers the request; use
  `role="status"` only for the resend confirmation `Note` (avoid repeated
  announcements).
- Keep errant-plain-`Error` behavior: never convert unexpected backend
  responses into "network" text for the user (§4).
- Security: keep tokens/sessionIds out of UI/console (current state
  compliant); the resend call must not log `sessionId`/`message`; auth
  endpoint 401 handling must stay excluded from the global unauthorized
  redirect (add `mfaResend` to `AUTH_401_ENDPOINTS` for explicit intent).
- Double submission: credentials already guarded; guard MFA (§4).

## 9. File-by-File Implementation Plan

- `src/modules/auth/schemas/mfa.schema.ts` — **create** — `mfaCodeSchema`
  (6-digit numeric). Purpose: single source of truth for MFA code
  validation.
- `src/modules/auth/schemas/index.ts` — **modify** — re-export
  `mfaCodeSchema` + inferred type.
- `src/modules/auth/types/auth.dto.ts` — **modify** — add
  `MfaResendRequestDTO` (`{ sessionId }`). Purpose: typed resend payload.
- `src/modules/auth/services/auth.service.ts` — **modify** — add
  `resendMfaCode(sessionId)`; fix `managementLogin` to raise a proper
  `ApiError` instead of a plain `Error`. Purpose: resend support + accurate
  error category.
- `src/modules/auth/services/index.ts`, `src/modules/auth/index.ts` —
  **modify** — export the new service/types.
- `src/modules/auth/components/MfaVerification.tsx` — **create** (moved from
  `src/shared/components/auth/MfaVerification.tsx`) — re-implement with RHF +
  `mfaCodeSchema`, `useAsyncAction` guard, typed error handling, resend with
  cooldown, expiry hint, `Note`/`Alert`/`Button`/`Input` from shared, focus
  management (heading on mount, input on validation failure), and an
  `onExpired` callback calling back to the page. Purpose: fix MFA validation,
  double-submit, errors, resend; resolves the layer violation.
- `src/shared/components/auth/MfaVerification.tsx` — **delete** — replaced by
  the module version.
- `src/shared/components/auth/index.ts` — **modify** — remove the
  `MfaVerification` re-export.
- `src/pages/auth/ManagementLoginPage.tsx` — **modify** — import the module
  `MfaVerification`; on `onExpired` clear `MFA_SESSION_KEY`, reset `mfa`,
  focus the email input; adopt the `AuthShell` (below). Purpose: expired-MFA
  return-to-login + visual shell.
- `src/modules/auth/components/LoginForm.tsx` — **modify** — pass `required`
  to `Input`/`PasswordInput`. Purpose: `aria-required` + asterisks.
- `src/shared/components/auth/AuthShell.tsx` — **create** — brand lockup +
  optional badge + white card surface + content slot, on `CenteredPage`.
  Purpose: polished, consistent auth presentation (management only initially).
- `src/shared/components/auth/index.ts` — **modify** — export `AuthShell`.
- `src/shared/config/constants.ts` — **modify** — add `MFA_CODE_LENGTH`,
  `MFA_RESEND_COOLDOWN_MS` (and optional `MFA_EXPIRED`/`INVALID_SESSION`
  error codes if the backend contract confirms them). Purpose: remove magic
  numbers.
- `src/shared/lib/api/axios.ts` — **modify** — add
  `API_ENDPOINTS.auth.mfaResend` to `AUTH_401_ENDPOINTS` (explicit intent).
  Purpose: resend 401 is a local MFA-session failure, not a global logout.
- Optional (`recover` consistency, not login-critical): reuse `AuthShell` in
  `ManagementRecoverPage` later — keep out of this task.

## 10. Implementation Order

1. **Functional/security**: `mfa.schema.ts`, DTO + `resendMfaCode`, fix
   `managementLogin` error, `axios.ts` 401 exclusion.
2. **MFA flow**: move + rework `MfaVerification` (validation, double-submit
   guard, typed errors, resend, expiry), wire `onExpired` in
   `ManagementLoginPage`.
3. **Validation/a11y baseline**: `required` props in `LoginForm`.
4. **Visual/UX**: `AuthShell`, adopt in `ManagementLoginPage`, portal badge,
   MFA-step presentation.
5. **Verify**: `npm run format && npm run lint && npm run build`, plus the
   10-point checklist in `docs/DESIGN_SYSTEM.md` §20.15 (keyboard focus,
   focus on validation failure / back-to-login, `aria-required`, reduced
   motion, single `h1`, 44 px targets, dark-contrast tokens).

## Limitations / Open Points

- Backend response shapes for `mfa/resend` and the exact expired-code code
  (`SESSION_EXPIRED` vs other) are not visible in this repo; the error
  mapping in §4 is designed to fall back safely to the generic + return-to-
  login behavior confirmed by the product, and the cooldown value
  (`MFA_RESEND_COOLDOWN_MS`) should be tuned to the backend's throttling.
- The UX "to the user's email" phrasing should follow whatever the backend
  `message` provides; the UI must never echo the code itself.
