# HTTP Integration Layer and Reusable API Client — Votium Web

---

## 1. Overview

### Objective

Extend and harden the existing Axios-based HTTP integration layer so that the application has a centralized, consistent, and reusable mechanism for consuming backend APIs. This plan covers:

- **API communication** through a single Axios instance.
- **Base URL configuration** via the existing environment configuration system.
- **Standard HTTP headers** configured centrally, still overridable per request.
- **Authentication token injection** via the Zustand auth store.
- **Error normalization** into a consistent frontend model.
- **Session expiration (401) handling** with coordinated, idempotent logout.
- **Authorization (403) handling** that preserves the session.
- **Backend business error mapping** into user-safe messages.
- **Form validation error mapping** into field-level errors.
- **Request deduplication** for idempotent concurrent requests.
- **Asynchronous operation management** (loading/submission state) as a reusable utility.
- **Request cancellation** where justifiable.

### Scope

The scope is the **HTTP infrastructure layer** located under `src/shared/lib/api/`, the **error model/types**, and small **reusable utilities/hooks** under `src/shared/`. It also includes installing the **form infrastructure** (React Hook Form + Zod + `@hookform/resolvers`) and defining how normalized field errors integrate with both the existing `shared/components/ui` `<Field>`/`<Input>`/etc. components and RHF. The plan does **not** implement feature pages or feature services beyond the existing auth service. The scope explicitly **distinguishes** infrastructure concerns from auth/session, routing, feature services, and form/UI concerns (see §15).

### Role of the Existing Axios Client

An Axios client **already exists** at `src/shared/lib/api/axios.ts` and was implemented during the _session-management-authentication-context_ task. It already:

- Configures `baseURL` from `envConfig.apiUrl`.
- Sets `timeout: 10_000` and `withCredentials: true`.
- Injects the JWT token from `useAuthStore` in a request interceptor.
- Clears auth on `401` in a response interceptor.

This plan **extends** this implementation rather than replacing it. The current architecture (single shared Axios instance + interceptors + Zustand store) is fundamentally compatible with all required functionality. No repository evidence requires a rewrite.

### Relationship with Authentication and Session Management

The HTTP client reads authentication state from `useAuthStore` but does **not** own authentication business logic. Authentication state, session restoration, logout orchestration, and role detection remain in the auth layer (store, `SessionRestorer`, guards, layouts, and the auth service module). The HTTP client only:

1. Reads the token for injection.
2. Normalizes errors.
3. On a normalized `401`, triggers a **single** session-clear + redirect (coordinated, idempotent).

---

## 2. Current Implementation Analysis

### 2.1 Location of the Current Axios Client

- `src/shared/lib/api/axios.ts` — Axios instance + interceptors.
- `src/shared/lib/api/index.ts` — Barrel re-exporting `apiClient`.

### 2.2 Axios Configuration (verified)

```ts
// src/shared/lib/api/axios.ts
export const apiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: true,
})
```

- **Base URL:** from `envConfig.apiUrl` (`VITE_API_URL`, default `http://localhost:3000`).
- **Timeout:** 10 seconds.
- **Credentials:** `withCredentials: true` — sends cookies cross-origin (relevant for the primary cookie-based auth mechanism, see §2.9).

### 2.3 Default Headers

`axios.create()` sets no custom default headers. Axios defaults apply (`Accept: application/json, text/plain, */*`, `Content-Type: application/json` for JSON payloads). No additional standard headers are configured.

### 2.4 Token Injection (request interceptor) (verified)

```ts
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
```

- Reads token directly from the Zustand store via `useAuthStore.getState()`. This is **correct** and avoids circular dependencies (the store does not import the API client).
- Injects `Authorization: Bearer <token>` only when a token exists.
- **Public requests** (no token) simply omit the header.

### 2.5 Response Interceptor / 401 Handling (partially implemented)

```ts
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clearAuth()
    }
    return Promise.reject(error)
  },
)
```

- **Present but incomplete:** it clears auth on `401` but **does not redirect**, **does not deduplicate concurrent 401 handling**, and does **not normalize** the error. This is the primary gap in the existing implementation.

### 2.6 Error Handling

- There is **no** error normalization. Raw Axios errors propagate to callers.
- `getCurrentUser()` in `src/modules/auth/services/auth.service.ts` wraps calls in `try/catch` and returns `null` on any failure.
- `logout()` swallows errors via `.catch(() => {})`.
- Login/MFA pages catch errors locally and display hardcoded messages.

### 2.7 API Service Architecture (verified)

A single feature service exists: `src/modules/auth/services/auth.service.ts`, which imports `apiClient` and `API_ENDPOINTS` and applies the mapper pattern:

```ts
const { data } = await apiClient.post<LoginResponseDTO>(
  API_ENDPOINTS.auth.login,
  credentials,
)
```

This conforms to `docs/ARCHITECTURE.md` §"Services". Feature services consume the shared `apiClient`.

### 2.8 Environment Configuration (verified)

- `src/config/env.d.ts` — declares `VITE_API_URL` and `VITE_REFRESH_INTERVAL_MS`.
- `src/shared/config/env.config.ts` — `envConfig.apiUrl`, `refreshIntervalMs`, `isDev`, `isProd`.
- `.env.example` — `VITE_API_URL=http://localhost:3000`, `VITE_REFRESH_INTERVAL_MS=30000`.
- The HTTP client obtains the base URL from `envConfig.apiUrl`. **No URL is hardcoded in the client or services.** This is correct and must be preserved.

### 2.9 Authentication Integration (verified)

- **Backend mechanism:** `withCredentials: true` indicates cookie-based authentication is the primary mechanism. The `SessionRestorer` calls `GET /api/v1/users/me` on load **without** a persisted token (the store has no `persist` middleware and is empty on reload), confirming the browser sends an HttpOnly session cookie. The optional `Authorization: Bearer` header supports a secondary JWT path (e.g., MFA flow where a short-lived access token is returned).
- **Store:** `src/shared/stores/useAuthStore.ts` — `user`, `token`, `status`, `setAuth`, `clearAuth`, `setLoading`. No `persist` middleware (matches prior security decision).
- **Hook:** `useAuth()` at `src/shared/hooks/useAuth.ts` returns `{ user, status }`.
- **Session restoration:** `src/shared/components/auth/SessionRestorer.tsx`.
- **Logout:** `src/modules/auth/services/auth.service.ts` `logout()` + `clearAuth()` in layouts. Role-aware redirect via `roleLogin()` in `src/shared/utils/routes.ts`.
- **Route protection:** `AuthGuard` / `PublicOnlyGuard` in `src/shared/components/auth/AuthGuard.tsx`.
- **Route constants:** `ROUTES` and `USER_ROLES` in `src/shared/config/constants.ts`.

### 2.10 Async Operation and Cancellation Patterns

- **Async operation state** is manual: login pages and MFA use `useState` for `loading`/`error` booleans. `Button` supports `isLoading`/`loadingText`. `ConfirmDialog` supports `isLoading`.
- **Cancellation:** no AbortController/signal usage except a boolean `cancelled` flag in `SessionRestorer`.

### 2.11 Notification / Feedback Infrastructure (verified)

- `src/shared/components/ui/notify.ts` — `notify.success/error/warning/info` (sonner).
- `src/shared/components/ui/toaster.tsx` — `VotiumToaster` mounted in `App.tsx`.
- `src/shared/components/ui/alert.tsx` — inline `Alert` for contextual errors.

### 2.12 Form Handling and Validation

- **Form library:** none installed. Zod 4 is present **only as a transitive dependency** (from `zod-validation-error`); it is **not** a direct dependency in `package.json` and is **not used** in `src/`. React Hook Form and `@hookform/resolvers` are **not** installed.
- Forms are plain HTML with `useState` (login, MFA pages).
- **Existing `shared/components/ui` form components** (the future form building blocks) already accept `error?: ReactNode` and `id`, and render an inline `role="alert"` message:
  - `Field` (`field.tsx`): props `id`, `label`, `helper`, `error`, `required`.
  - `Input` (`input.tsx`): props `id`, `label`, `helper`, `error`, `required`.
  - `PasswordInput`, `Select`, `FileInput`, `Textarea`, `SearchableSelect`, `RadioGroup`: same `error?: ReactNode`/`id` pattern.
  - `Checkbox`: prop `error?: boolean` only.
  - This means a field-error mapper returning `Record<field, message>` can be fed directly into each component's `error={errors[field]?.message}` (RHF) or `error={fieldErrors[field]}` (plain state).

### 2.13 Type Definitions

- `src/shared/types/auth.types.ts` — `UserRole`, `AuthUser`, `AuthStatus`, `AuthSession`.
- **No** `api.types.ts` and **no** `ApiError` / error response types exist. `docs/ARCHITECTURE.md` specifies `src/shared/types/api.types.ts` as a target (`ApiResponse`, `PaginatedResponse`, `ApiError`) — this file **does not exist yet**.

### 2.14 Naming Conventions and Import Aliases

- Alias `@/` → `src/`.
- Files: `x.service.ts`, `x.store.ts` (`useXStore.ts`), `x.types.ts`, `x.dto.ts`, `x.mapper.ts`, `useX.ts` hooks, `x.ts` for utilities.
- Barrels: each folder has `index.ts` re-exporting with explicit `.ts`/`.tsx` extensions.
- `erasableSyntaxOnly` is enabled — **enums and parameter properties are not allowed**; use union types / `as const`.

### 2.15 Summary: Existing State vs. Requirements

| Area                               | State                | Verdict                              |
| ---------------------------------- | -------------------- | ------------------------------------ |
| Axios instance + base URL          | Implemented          | **Correct, preserve**                |
| Timeout (10s)                      | Implemented          | **Correct, preserve**                |
| `withCredentials`                  | Implemented          | **Correct, preserve**                |
| Token injection                    | Implemented          | **Correct, preserve**                |
| Standard/central headers           | Not configured       | **Gap — add minimal**                |
| Response interceptor normalization | Not implemented      | **Gap — add**                        |
| 401 handling (clear + redirect)    | Partial (clear only) | **Gap — add redirect + idempotency** |
| 403 handling                       | Not implemented      | **Gap — add**                        |
| Error normalization model          | Not implemented      | **Gap — add**                        |
| Backend error contract mapping     | Not implemented      | **Gap — add**                        |
| Form field error mapping           | Not implemented      | **Gap — add**                        |
| Request deduplication              | Not implemented      | **Gap — add utility**                |
| Async operation utility            | Manual only          | **Gap — add hook**                   |
| Request cancellation               | Not implemented      | **Gap — add support**                |
| Notification integration           | Exists (sonner)      | **Reuse, do not duplicate**          |

---

## 3. Requirements Gap Analysis

### 3.1 Base URL & Environment — ✅ Satisfied

Correctly wired via `envConfig.apiUrl`. No change required beyond **optional** validation/fallback (see §5).

### 3.2 Standard HTTP Headers — ⚠️ Partial

Axios default `Content-Type`/`Accept` suffice for JSON. The plan adds a **minimal** set of central defaults (`Accept: application/json`) without hardcoding backend-only headers, and preserves per-request override. Do not add unnecessary headers.

### 3.3 Token Injection — ✅ Satisfied (validate & preserve)

Current interceptor is correct. Preserve. The only addition is a normalized-auth helper, not a rewrite.

### 3.4 Error Normalization — ❌ Missing

No normalized model. This is the main missing piece. Requires a new `ApiError` model and a normalizer that consumes the backend contract (§4, §7).

### 3.5 Backend Standard Error Contract — ❌ Not implemented in repo

The repo contains **no** backend error contract documentation in `docs/` and **no** API error types. The example structure in the task (`statusCode`, `error`, `message`, `timestamp`, `path`) is **unverified**. The validation sub-structure is **unknown**. The plan must treat the contract as a **to-be-confirmed** assumption (§8) and build a normalizer tolerant to both string `message` and structured `details`.

### 3.6 Business Error Mapping — ❌ Missing

No mapping exists. Requires a mapping layer (§6, §8).

### 3.7 Form Validation Error Mapping — ❌ Missing

No mapping exists. Requires a mapper that transforms normalized validation errors into `{ field, message }` entries + form-level errors, adapted to (a) the existing `shared/components/ui` components that consume an `error?: ReactNode` prop, and (b) React Hook Form's `setError` contract. Forms currently use `useState`; RHF + Zod will be introduced as the form foundation (§10).

### 3.8 HTTP Status Handling — ⚠️ Partial (401 only, incomplete)

401 exists but lacks redirect, dedup, and normalization. 403 and all other codes (`400`, `404`, `409`, `422`, `429`, `500`, `502`, `503`) are unhandled (§9).

### 3.9 Network Failures & Timeouts — ❌ Missing

No network-error vs. timeout vs. cancellation distinction. Axios already sets `timeout`, but no normalized handling exists (§7, §13).

### 3.10 Request Deduplication — ❌ Missing

No utility exists. Must be added as a reusable utility, applied conservatively (§11).

### 3.11 Async Operation Management — ⚠️ Manual only

Loading/error state is duplicated manually across pages. A reusable hook is appropriate (§12).

### 3.12 Request Cancellation — ❌ Missing

No AbortController wiring in the client. Must be added in a justifiable, opt-in manner (§13).

### 3.13 Auth/Session Integration — ✅ Mostly satisfied

Store, restoration, logout, roles, and route constants exist and are correct. The only HTTP-layer change is the 401 coordinator (§14).

### 3.14 API Client Architecture — ✅ Satisfied

Single shared instance + feature services is correct and matches `ARCHITECTURE.md`. Extend, do not redesign.

### 3.15 Separation of Responsibilities — ⚠️ Needs explicit codification

The boundaries are largely correct but are not yet codified. The plan documents them explicitly (§15) and keeps feature-specific auth logic out of the client.

### 3.16 Security — ⚠️ Partial

Token injection is safe (no logging). Missing: no log of sensitive data, 401 dedup, and user-safe message guards (§14).

### Potential Implementation Risks

1. **Unverified backend error contract** — the `statusCode`/`error`/`message`/`details` structure is assumed, not confirmed. Mitigate with a tolerant normalizer and explicit documentation.
2. **Cookie vs. token ambiguity** — both mechanisms are partially supported. Do not assume one exclusively.
3. **Circular dependency** between HTTP client and auth/store — mitigated by reading state via `useAuthStore.getState()` and by a redirect helper that does not import the router (uses `window.location` or a registered callback).
4. **`erasableSyntaxOnly`** — no TS enums; use const objects/union types.
5. **Sonner `files`/`details`** — keep error-toast mapping in a UI-adjacent helper, not inside the raw client, to preserve separation.

---

## 4. API Client Architecture Strategy

### 4.1 Core Decision: Extend the Single Existing Instance

The existing `apiClient` in `src/shared/lib/api/axios.ts` remains the **single shared Axios instance**. Rationale:

- `ARCHITECTURE.md` prescribes one client consumed by all feature services.
- One client guarantees a single interceptor chain (normalization, 401 coordination) — critical for deduplication and idempotent logout.
- No need for multiple clients (no evidence of distinct auth/API domains requiring different base URLs).

### 4.2 Proposed File Layout (extended, following `ARCHITECTURE.md`)

```
src/shared/lib/api/
├── index.ts               # barrel
├── axios.ts               # apiClient + transport-level configuration (keep/extend minimally)
├── normalize.ts           # normalizeError(): AxiosError → ApiError
├── auth401.ts             # coordinated 401 logout/redirect (single-flight)
└── dedupe.ts              # deduplicateRequest() helper
```

Plus:

```
src/shared/types/
├── api.types.ts           # ApiError, ApiErrorType, FieldError, ApiPaginatedResponse<T> (new)
```

And utilities/hooks:

```
src/shared/utils/
└── map-validation-errors.ts   # ApiError.validation → FieldError[] / field:message map (ui-agnostic core + RHF adapter)
src/shared/hooks/
└── useAsyncAction.ts          # submission/loading/error state
```

### 4.3.1 Form Infrastructure (installed dependencies)

Zod is already transitively present; normalize it into a **direct** dependency, and add the form stack as direct dependencies:

| Package               | Version | Purpose                                                                     |
| --------------------- | ------- | --------------------------------------------------------------------------- |
| `zod`                 | 4.x     | Schema validation + type inference (already transitive; promote to direct). |
| `react-hook-form`     | 7.x     | Controlled forms.                                                           |
| `@hookform/resolvers` | 5.x     | `zodResolver` bridging RHF ↔ Zod.                                           |

These match the `docs/ARCHITECTURE.md` target stack. The HTTP layer **does not** import RHF; only the form/UI integration layer does (§15).

### 4.3 Component Responsibilities

| Component                  | Responsibility                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `axios.ts`                 | Create `apiClient`, set `baseURL`/`timeout`/`withCredentials`, register the **normalizing response interceptor** and the **token request interceptor**. |
| `normalize.ts`             | Pure function `normalizeError(error: unknown): ApiError`. No side effects.                                                                              |
| `auth401.ts`               | `handleUnauthorized(): boolean` — single-flight clear + redirect, returns whether this caller should treat the error as handled.                        |
| `dedupe.ts`                | In-flight request map for idempotent GET deduplication.                                                                                                 |
| `api.types.ts`             | Shared `ApiError` + related types.                                                                                                                      |
| `map-validation-errors.ts` | Pure mapper `ApiError → FieldError[]`.                                                                                                                  |
| `useAsyncAction`           | Reusable async-state hook.                                                                                                                              |

### 4.4 Interceptor Organization

- **Request interceptor:** token injection (existing, preserved). Optionally attach `Accept` default via instance config.
- **Response interceptor (success):** pass-through (optionally unwrap `data` later if a standard envelope is confirmed — deferred, not assumed).
- **Response interceptor (error):** the single normalization + global side-effect point:
  1. `const normalized = normalizeError(error)`.
  2. If `normalized.isAuth` (401) → `handleUnauthorized()` and reject with `normalized`.
  3. Otherwise reject with `normalized`.

  Global **notification** is intentionally **not** triggered here for most codes, to avoid spamming toasts for feature-handled errors. Only auth-expiry issuance (if any) is global and it will be deduped (§9).

### 4.5 Type Organization

- `ApiError` lives in `src/shared/types/api.types.ts`.
- Feature DTOs remain in `src/modules/<feature>/types/*.dto.ts`.
- Domain types remain in `src/modules/<feature>/types/*.types.ts`.
- The `axios.ts` file stays thin; normalization/401/dedupe are extracted to sibling files to keep responsibilities readable and testable.

---

## 5. Environment and Request Configuration Strategy

### 5.1 Base URL Handling (preserve)

Keep `baseURL: envConfig.apiUrl`. No URL hardcoding anywhere. No separate env system introduced.

### 5.2 Validation / Fallback (optional hardening, low risk)

Consider a tiny guard in `env.config.ts` or `axios.ts`:

- If `!envConfig.apiUrl` in development, log a clear dev-only warning (never at runtime in production, and never logging tokens).
- Do **not** throw at import time for missing `VITE_API_URL` in production, because the value is a build-time constant and the build must still type-check. Document that `.env` must be present (already convention via `.env.example`).

Because `env.config.ts` currently returns `apiUrl` as `string` (untyped as undefined), changing behavior is optional. **Recommend** adding an `envConfig.isMissingApiUrl` flag that the client uses to surface a dev warning, without breaking builds.

### 5.3 Standard Headers (minimal)

Set in `axios.create({ headers: { Accept: 'application/json' } })`.

- Axios already sends `Content-Type: application/json` for object payloads; do **not** force it globally (would require `AxiosHeaders` and could interfere with FormData/multipart).
- Do not add backend-specific custom headers; none are evidenced.
- Per-request overrides remain fully supported by Axios (passing a `headers` config per call), so central defaults do not block customization.

### 5.4 Dynamic / Request-Specific Headers

- Token: request interceptor (existing).
- Feature-specific headers (e.g., `X-...`) are added per request by services when needed; none are required now.

### 5.5 Timeout Strategy (preserve)

Keep `timeout: 10_000`. A per-request override can be passed when a service needs a longer/shorter timeout. Timer-limit (`timeoutErrorMessage`) not needed.

---

## 6. Authentication Integration Strategy

### 6.1 Token Injection (preserve)

The existing request interceptor is correct and must be preserved:

- Read `useAuthStore.getState().token`.
- Attach `Authorization: Bearer <token>` if present.
- Public requests omit the header naturally.

### 6.2 Public vs. Protected Requests

- No explicit "public" marker needed; if no token exists, no header is sent. This already covers login and MFA (public, pre-auth).
- If future public endpoints must **never** send a token, services can strip it via a per-request `headers.Authorization = undefined` override. No client change required now.

### 6.3 401 Handling (extend)

Replace the inline `401` block with the single-flight `handleUnauthorized()`:

```ts
// auth401.ts
let handling = false
export function handleUnauthorized(authContext?: { role?: UserRole }): boolean {
  if (handling) return false // another caller already handling
  handling = true
  const { role } = useAuthStore.getState().user ?? {}
  useAuthStore.getState().clearAuth()
  const target = roleLogin(role ?? USER_ROLES.VOTER)
  window.location.assign(target) // full reload ensures clean state
  return true
}
```

- **Idempotent:** only the first caller performs the logout + redirect; subsequent concurrent 401s return `false` immediately.
- **Redirect:** uses `roleLogin(role)` from `src/shared/utils/routes.ts`, honoring voter/admin/auditor and the current authenticated context. Falls back to voter login when role is unknown.
- **Mechanism choice:** `window.location.assign` (full navigation) avoids coupling the HTTP client to `react-router` (prevents circular dependency) and guarantees the in-memory store is reset. This is preferred over programmatic router navigation from the interceptor.

### 6.4 Concurrent Authentication Failures

Handled by the `handling` single-flight flag (§6.3). No repeated `clearAuth()` calls, no repeated redirects, no repeated notifications (notification is intentionally skipped on 401 to avoid a toast + redirect storm).

### 6.5 Circular Dependency Avoidance

- `axios.ts` → imports `normalize.ts`, `auth401.ts`, store (getState only).
- `auth401.ts` → imports store + `routes` util. It does **not** import the router or any page. It does **not** import `axios.ts`.
- Store and services never import `axios.ts` **inside the HTTP layer** stack; the store is a pure state container.
- Result: no cycle is introduced.

### 6.6 Responsibilities Remain Split (see §15)

HTTP client handles transport + normalization + 401 orchestration. It does **not** own login, logout-flow, session restoration, or role detection (those remain in the auth module / `SessionRestorer` / guards / layouts).

---

## 7. Error Normalization Strategy

### 7.1 Normalized Error Model

Add to `src/shared/types/api.types.ts` (new file, satisfying `ARCHITECTURE.md`'s `api.types.ts` target):

```ts
export type ApiErrorType =
  | 'network' // no response (DNS/CORS/connection)
  | 'timeout' // ECONNABORTED / axios timeout
  | 'canceled' // request aborted by the app
  | 'business' // HTTP response with a backend business/schema error body
  | 'http' // HTTP response, no parseable backend body
  | 'unknown' // any other client-side failure

export interface FieldError {
  field: string // normalized backend field key
  message: string // user-safe message
}

export interface ApiError extends Error {
  type: ApiErrorType
  status?: number // HTTP status when a response exists
  code?: string // backend `error` identifier (e.g. 'VALIDATION_ERROR')
  message: string // normalized, user-safe message (Error.message)
  rawMessage?: string // NON-user-facing: original backend message (dev/debug only)
  fields?: FieldError[] // present when validation errors exist
  isAuth: boolean // true when status === 401 or 403 (per policy)
  isForbidden: boolean // true when status === 403
  causedByCancel: boolean // convenience mirror of type === 'canceled'
}
```

> `Error.message` is always set to a user-safe value. `rawMessage` (if the backend message must be surfaced) is **only** set when it is known to be safe/user-facing (see §8) and is never rendered by default UI helpers.

### 7.2 Normalizer Algorithm (`normalize.ts`)

```ts
normalizeError(error: unknown): ApiError
```

1. If `axios.isCancel(error)` or `error.code === 'ERR_CANCELED'` → type `canceled`, `message: ''` / not surfaced.
2. If `error.code === 'ECONNABORTED'` or timeout marker → type `timeout`, message "The request timed out. Please try again."
3. If `!error.response` → type `network`, message "Unable to reach the server. Check your connection and try again."
4. If `error.response`:
   - Try to parse `error.response.data` against the backend contract (§8).
   - On parse success → type `business`, set `status`, `code`, normalized `message`, optional `fields`.
   - On parse failure → type `http`, `status`, generic `message` per status (§9).
5. Set `isAuth = status === 401 || status === 403`, `isForbidden = status === 403`.
6. Never include `error.config`, `error.request`, or headers in the normalized object (avoid leaking tokens/sensitive request data).

### 7.3 What Is Safe to Expose

- **Safe to display by default:** normalized `message` (from backend message **only when user-safe/per §8**) and generic status messages.
- **Not safe / not exposed by default:** `rawMessage`, request config, `Authorization` header, tokens, full Axios error object, stack traces.

### 7.4 Consumption

Pages, components, forms, auth flows, notifications, and services all consume `ApiError`. Feature code performs `if (err instanceof ApiError)` checks or uses `isApiError(err)` type guard (exported from `normalize.ts`) — never raw `AxiosError` inspection.

---

## 8. Backend Error Contract Analysis and Mapping

### 8.1 Verified vs. Assumed (critical)

**Verified from repository:** the only concrete contract evidence is the `LoginResponseDTO`/`MfaVerifyResponseDTO` success shapes in `src/modules/auth/types/auth.dto.ts`. There is **no** documented or code-based backend error contract in `docs/` or `src/`. The task's example structure is therefore an **assumption to be confirmed**, not a verified contract.

### 8.2 Assumed Standard Error (Task Example)

```json
{
  "statusCode": 500,
  "error": "INTERNAL_SERVER_ERROR",
  "message": "An unexpected error occurred...",
  "timestamp": "...",
  "path": "/example"
}
```

### 8.3 Validation Error Sub-Structure (UNKNOWN — must verify)

The full validation structure is **unknown**. Two plausible shapes must be supported by the normalizer + mapper:

- **(A) Flat array:**
  ```json
  {
    "statusCode": 422,
    "error": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "field": "email", "message": "Email is already in use" },
      { "field": "password", "message": "Must be at least 8 characters" }
    ]
  }
  ```
- **(B) Object map:**
  ```json
  { "errors": { "email": ["Email is already in use"], "password": [...] },
    "message": "Validation failed" }
  ```

The plan instructs the implementer to **confirm with the backend team / API docs** which shape is used and to support **both** defensively (the normalizer detects an array vs. object `details`/`errors`). Multiple field errors, error codes, and `message`-as-structure are all handled generically.

### 8.4 Business vs. Infrastructure Errors

Because there is no documented distinction, the plan defines the policy:

- Treat any structured, parseable backend response as potentially containing a **user-safe message**. Do **not** auto-display `rawMessage`.
- Define an **allowlist of safe user-facing error codes** in `src/shared/config/constants.ts` or a small map, e.g. known codes whose `message` is product-authored (`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `SESSION_EXPIRED`, etc.). For these, the backend `message` is displayed. All other codes fall back to generic user-safe text.
- **Technical errors** (`500`, `502`, `503`, unexpected) always use generic messages and never expose internals (§9).

### 8.5 Mapping Rules (normalized → display)

| Category                                | Source     | Display                                    |
| --------------------------------------- | ---------- | ------------------------------------------ |
| Known business code + user-safe message | allowlist  | backend `message`                          |
| Business error, code not allowlisted    | —          | generic fallback by status                 |
| Validation                              | `fields[]` | per-field messages (mapped to form in §10) |
| Timeout / network                       | generated  | user-safe generic                          |
| Server (500/502/503)                    | generated  | "Something went wrong. Please try again."  |
| Canceled                                | —          | suppress (no notification)                 |

---

## 9. HTTP Status Handling Strategy

Centrally, the response interceptor normalizes but **does not toast** for most codes (avoids notification storms and lets features decide). Exceptions noted below.

| Status        | `ApiError.type`     | Central Behavior                                                                 | Feature Handling                                                              |
| ------------- | ------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 401           | `business` / `http` | `handleUnauthorized()` single-flight clear+redirect; `isAuth=true`; **no toast** | none needed                                                                   |
| 403           | `business` / `http` | `isForbidden=true`; **preserve session; no logout; no redirect**                 | feature shows "You don't have permission" via `notify.error` / inline `Alert` |
| 400           | `business`/`http`   | normalize; generic 400 message                                                   | feature/inline                                                                |
| 404           | `http`              | generic "Not found"; feature decides (populate error state)                      | feature                                                                       |
| 409           | `business`/`http`   | normalize; if backend supplies safe message, use it                              | feature                                                                       |
| 422           | `business`          | normalize **validation** into `fields[]`                                         | mapped to form (see §10)                                                      |
| 429           | `http`              | generic "Too many requests. Try again shortly."                                  | feature (optional retry)                                                      |
| 500/502/503   | `http`              | generic server message                                                           | feature shows retry option                                                    |
| Other 4xx/5xx | `http`              | generic fallback by range                                                        | feature                                                                       |

- **Required centralized behaviors:** (1) 401 → coordinated logout/redirect; (2) 422 → validation extraction; (3) 403 → session preserved. Everything else remains **feature-level**, enabled via the normalized `ApiError`.
- **403 is explicitly NOT treated** as session expiration. The store is untouched, no redirect.

---

## 10. Form Error Mapping Strategy

### 10.1 Form Foundation (in scope)

React Hook Form + Zod + `@hookform/resolvers` are **installed in this task** (§4.3.1) as the form foundation, per `docs/ARCHITECTURE.md`. Forms are built with the existing `shared/components/ui` components (`Input`, `PasswordInput`, `Select`, `Textarea`, `FileInput`, `Field`, etc.), which accept `error?: ReactNode` and `id` and render an inline `role="alert"` message. The **HTTP layer does not import RHF**; RHF integration is confined to the form/UI layer (§15).

### 10.2 Mapper (`src/shared/utils/map-validation-errors.ts`)

Core, ui-agnostic pure function:

```ts
export interface NormalizedFieldErrors {
  fields: Partial<Record<string, string>> // field → user-safe message
  root?: string // form-level error (unknown fields / no field context)
}
export function mapApiValidationErrors(err: ApiError): NormalizedFieldErrors
```

- Splits `err.fields` into known fields (`fields`) and **unknown fields** (collected into `root` with a generic message, since the UI has no input to attach them to).
- Normalizes field keys: strips `data.`, `body.`, `attributes.`, `user.` prefixes; converts `snake_case` → `camelCase` if that is the backend convention (verify before enabling).
- Form-level backend messages (no field context) and non-validation business messages go to `root`.

### 10.3 Integration with RHF

A thin adapter maps `NormalizedFieldErrors` into RHF's `setError` contract (feature/form layer only):

```ts
function applyServerErrors(
  err: ApiError,
  setError: UseFormSetError<T>,
  formFields: readonly (keyof T)[],
) {
  const { fields, root } = mapApiValidationErrors(err)
  for (const [name, message] of Object.entries(fields)) {
    if ((formFields as readonly string[]).includes(name)) {
      setError(name as keyof T, { type: 'server', message })
    }
  }
  if (root) setError('root.serverError', { type: 'server', message: root })
}
```

- Boundary validation (`zodResolver`) and **server/schema validation** coexist: schema errors render on submit via RHF; server field errors are applied via `setError` and render immediately.
- Unknown fields → `root.serverError`, rendered as a form-level `Alert` (or RHF `root.errors` in future).

### 10.4 Rendering With the Existing ui Components

- `error?: ReactNode` maps to RHF `errors[field]`:

```tsx
<Input {...register('email')} error={errors.email?.message} />
<PasswordInput {...register('password')} error={errors.password?.message} />
<Select {...register('role')} error={errors.role?.message} options={...} />
```

- `Checkbox` takes `error?: boolean` only; pass `error={!!errors.agree?.message}` and render the message via a sibling `Field`/`Alert` if needed.
- Form-level errors use `Alert variant="error"` or `notify.error`.
- Not expanding the ui components is **out of scope**; only the mapper/adapter is created so future forms can pass `errors.x?.message` directly.

### 10.5 Multiple & Unknown Field Errors

- Multiple: all returned in `fields`; RHF renders each next to its input.
- Unknown fields: surfaced at `root` so the user is not silently ignoring a validation they cannot see.

### 10.6 Login/MFA Migration (in scope, minimal)

The current `useState`-based login/MFA flows are migrated to `useForm` + `zodResolver` with the `ui` components (`Input`/`PasswordInput`), consuming `mapApiValidationErrors` + the adapter for server errors. This demonstrates the end-to-end mapping. Other feature forms do not exist yet.

---

## 11. Request Deduplication Strategy

### 11.1 Eligible Requests — Conservative

Deduplication applies **only** to **safe, idempotent GET requests** where concurrent callers want the same result. It is a **reusable utility**, not a default behavior of every GET.

**Do NOT deduplicate:**

- `POST`, `PUT/PATCH`, `DELETE` (never — would suppress legitimate user actions / mutations).
- Any GET that is cancellable or time-sensitive in a way that sharing would be wrong (dedupe and cancellation are mutually exclusive: a canceled deduplicated request must not abort the shared promise).
- Mutations, uploads, polling with distinct expectations.

### 11.2 Utility (`src/shared/lib/api/dedupe.ts`)

```ts
export function deduplicateRequest<T>(
  key: string,
  factory: () => Promise<T>,
): Promise<T>
```

- Maintains a `Map<string, Promise<T>>` of in-flight requests.
- On call with an existing key: return the shared promise.
- On first call: run `factory()`, store the promise, and remove it from the map in a `finally` (cleanup after settle).
- On failure: the shared promise rejects; each awaiting caller sees the rejection; the entry is removed so a retry starts fresh.
- On cancellation: since GET dedupe is used with uncancelled requests, cancellation is not mixed; if a caller cancels, it must use a separate flow (not dedupe) or accept that the cancellation is ignored for the shared promise (document this tradeoff).

### 11.3 Request Identity

`key` is generated by the caller (feature/service) from stable parameters, e.g. `${endpoint}?${serializedQuery}`. The plan does not auto-derive identity from Axios config (keeps it explicit and controllable).

### 11.4 Concurrent Callers & Cleanup

- All concurrent callers receive the same resolved/rejected result.
- Pending entries are cleaned on settle (`finally`). No memory leak.
- Failure does not poison future calls (entry removed).

### 11.5 Placement

Expose as a thin wrapper usable by feature services/hooks, e.g. `apiClient.get` composed with `deduplicateRequest` _inside_ the service layer when needed — not baked into the Axios instance, to keep dedupe explicit and opt-in.

---

## 12. Asynchronous Operation Strategy

### 12.1 Scope Split

- **Global HTTP concerns** (network, normalization, cancellation) live in the HTTP layer.
- **Feature-level async state** lives in features / the `useAsyncAction` hook.
- **Form submission state** lives in the RHF form (`formState.isSubmitting`/`isLoading`), integrated with `useAsyncAction` (§12.5).

The HTTP client does **not** hold loading state.

### 12.2 Reusable Hook (`src/shared/hooks/useAsyncAction.ts`)

```ts
interface AsyncActionState<T> {
  run: (args?: unknown) => Promise<T | undefined>
  isLoading: boolean
  error: ApiError | null
  data: T | null
  isSuccess: boolean
  reset: () => void
}
export function useAsyncAction<T>(
  action: (...args: never[]) => Promise<T>,
  options?: {
    onSuccess?: (data: T) => void
    onError?: (err: ApiError) => void
  },
): AsyncActionState<T>
```

- Sets `isLoading` during execution; prevents concurrent re-runs while loading (guards duplicate submission).
- Captures normalized `ApiError` and optionally invokes `onError`.
- `reset()` clears error/data; `run` returns `undefined` (and does nothing) if already loading.
- `isSuccess` flips on completion for success feedback.

### 12.3 Integration with UI

- `Button` already supports `isLoading`/`loadingText` — the hook feeds these.
- `ConfirmDialog` already supports `isLoading` — the hook feeds it for confirm dialogs.
- Login/MFA pages can migrate from manual `useState` to `useAsyncAction`, unifying duplicate-submission prevention.

### 12.4 Success State

`isSuccess` enables clearing a form or showing a confirmation. Actual notifications use `notify.success` from the feature layer (not the hook), preserving separation.

### 12.5 Form Submission Concurrency (RHF + useAsyncAction)

- RHF `handleSubmit` calls a submit handler guarded by `useAsyncAction`: while `isLoading`, re-submits are ignored (double-submit prevention).
- The submit `Button` receives `isLoading={isLoading}`/`loadingText`, satisfying `DESIGN_SYSTEM.md` §16.6 (prevent duplicate actions during processing).
- On failure: `onError` routes the normalized `ApiError` → `applyServerErrors` (field/root) or `notify.error` (business/form-level).
- On success: `onSuccess` handles navigation (`roleHome`) / MFA handoff.

### 12.6 Concurrent Operations (beyond forms)

- **Concurrent identical GETs** → handled by `deduplicateRequest` (§11) when the service opts in.
- **Concurrent mutations** → never deduplicated; guarded per-component by `useAsyncAction` (`isLoading`).
- **Race between rapid requests** (e.g. search) → latest-wins via AbortController (§13).
- UI must reflect per-operation state; global "one request at a time" is **not** enforced (would serialize unrelated features).

---

## 13. Request Cancellation Strategy

### 13.1 When Cancellation Is Appropriate (opt-in, justified)

Cancellation is **not** auto-applied to every request. Justified use cases:

- **Search / type-ahead** with rapidly changing input.
- **Route changes / stale responses** (component unmount should not update state).
- **Long polls / lists where the latest request wins.**

### 13.2 How Consumers Cancel

Expose cancellation at the **service layer** using Axios `signal`:

```ts
export async function searchElections(
  q: string,
  signal?: AbortSignal,
): Promise<Election[]> {
  const { data } = await apiClient.get<ElectionDTO[]>(API_ENDPOINTS.elections, {
    signal,
  })
  return electionMapper.toDomainList(data)
}
```

Components create `new AbortController()` and pass `controller.signal`. On unmount or input change, call `controller.abort()`.

### 13.3 Cancellation Detection & Feedback

- The normalizer maps canceled requests to `type: 'canceled'` (`axios.isCancel` / `ERR_CANCELED`).
- `useAsyncAction` treats `canceled` as **silent**: it does not set `error`, does not fire `onError`, and does not show any notification.
- `mapApiValidationErrors`/notify helpers skip `type === 'canceled'`.

### 13.4 Cleanup & Lifecycle

- A `useCancellableRequest`-style hook or explicit `AbortController` in `useEffect` cleanup aborts on unmount/stale.
- The plan includes a small optional `useAbortController` hook (or documents the manual `AbortController` + `useEffect` cleanup pattern) — **no new dependency**; uses native `AbortController`.
- Expected cancellations produce **no** error notifications.

### 13.5 Interaction with Deduplication

Cancellation and deduplication are **not** combined (see §11.1). A request that needs cancellation uses the direct service + signal path; a request that needs deduplication uses `deduplicateRequest` without a signal.

---

## 14. Security Considerations

### 14.1 Token Handling

- Token is read only from `useAuthStore.getState()`. Never duplicated into the HTTP client.
- Token is attached to `Authorization: Bearer` only. Never stored/logged by the client.
- The `normalize.ts` must **strip** `config`, `request`, and `headers` from any error object before it leaves the layer. Ensure `Authorization` headers never reach `ApiError` or UI.

### 14.2 Authorization Headers & Sensitive Data

- `ApiError` intentionally carries only `status`, `code`, `message`, `fields`, `type` — no headers, no request config, no token, no raw payloads.
- `rawMessage` (if present) is never rendered automatically by UI helpers; it is development-only.
- No console logging of tokens or authorization headers anywhere.

### 14.3 Error Logging

- In development, `normalize.ts` may `console.warn` a sanitized summary (type + status + code only) — no request bodies, no headers, no tokens.
- In production, no sensitive logging. If an error-reporting service (e.g. Sentry) is added later, configure it with `beforeSend` that scrubs header/config/token fields (documented for a future task).

### 14.4 Raw Axios Errors

- Never surfaced to users. All UI/feature code consumes `ApiError`.
- Guard utility `isApiError(err)` exported so features check the normalized type.

### 14.5 Session Invalidation & Expiration

- 401 → `handleUnauthorized()` clears the store and navigates (idempotent).
- Token expiration produces 401 from the backend; handled identically.
- 403 → session preserved (no logout).
- Backend remains responsible for actual token/cookie invalidation (documented boundary).

### 14.6 Concurrent 401 Handling

- Single-flight `handling` flag prevents multiple `clearAuth()`, multiple redirects, and repeated notifications.

### 14.7 User-Safe Messages

- Only allowlisted codes / product-authored messages are displayed verbatim from the backend.
- Server/network/timeout/unknown always use generic safe copy.
- No backend internal exception text, stack, SQL, or paths are exposed.

### 14.8 Frontend vs. Backend Responsibility Boundary

**Frontend:** secure transport config (`withCredentials`), token injection, safe client-side session state, user-safe message selection, no sensitive logging, no raw error exposure, cancellation.

**Backend:** token/cookie issuance and revocation, token expiry enforcement, CSRF (SameSite + CSRF tokens), CORS with credentials, returning the documented error contract, rate limiting, never sending secrets in error bodies.

---

## 15. Separation of Responsibilities

| Layer                                                               | Owns                                                                                                                                                                                               | Does NOT own                                                                  |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **HTTP Client** (`lib/api/*`)                                       | Request config, base URL, standard headers, token injection, interception, low-level error normalization, timeout, cancellation support, request dedupe helper, 401 orchestration (clear+redirect) | Auth business logic, routing policy, form state, toasts, feature data mapping |
| **Auth & Session** (store, `SessionRestorer`, guards, auth service) | Auth state, user info, session restoration, logout state, roles, login/logout API calls                                                                                                            | Transport, generic HTTP                                                       |
| **Routing** (routes, guards, `routes.ts` utils)                     | Route access, protection, redirect decisions, login destination selection                                                                                                                          | HTTP/transport                                                                |
| **API Services** (`modules/*/services`)                             | Endpoint-specific calls, payloads, DTO↔domain mapping                                                                                                                                              | Generic transport, error normalization decisions                              |
| **Forms & UI** (pages/modules components)                           | Field error display, loading states, user interaction, feature feedback                                                                                                                            | Transport, token injection                                                    |

The HTTP client stays a pure infrastructure layer; the auth store stays a pure state container; routing stays declarative. No single layer concentrates unrelated responsibilities.

---

## 16. File-by-File Implementation Plan

### 16.1 New Files

| #   | Path                                                            | Purpose                                                                                                                                                                              |
| --- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `src/shared/types/api.types.ts`                                 | `ApiError`, `ApiErrorType`, `FieldError`, optional `ApiPaginatedResponse<T>` type model.                                                                                             |
| 2   | `src/shared/lib/api/normalize.ts`                               | `normalizeError(error: unknown): ApiError` pure normalizer (network/timeout/cancel/business/http/unknown) + `isApiError` type guard. Strips sensitive data.                          |
| 3   | `src/shared/lib/api/auth401.ts`                                 | `handleUnauthorized()` single-flight 401 clear+redirect; imports `useAuthStore`, `roleLogin`, `USER_ROLES`.                                                                          |
| 4   | `src/shared/lib/api/dedupe.ts`                                  | `deduplicateRequest<T>(key, factory): Promise<T>` in-flight map with settle-time cleanup.                                                                                            |
| 5   | `src/shared/utils/map-validation-errors.ts`                     | `mapApiValidationErrors(err): NormalizedFieldErrors` — split known/unknown field errors + root (ui-agnostic core).                                                                   |
| 6   | `src/shared/utils/apply-server-errors.ts`                       | RHF adapter: `applyServerErrors(err, setError, formFields)` → `setError(name, { type: 'server', message })`; root → `root.serverError`.                                              |
| 7   | `src/shared/hooks/useAsyncAction.ts`                            | Reusable `run/isLoading/error/data/isSuccess/reset` async-state hook with duplicate-submission guard and silent-cancel behavior.                                                     |
| 8   | `src/modules/auth/schemas/login.schema.ts` (+`index.ts` barrel) | Zod schemas for voter/management login (`email`, `password`), `UserFormData` types via `z.infer`.                                                                                    |
| 9   | `src/modules/auth/components/LoginForm.tsx`                     | RHF + `zodResolver` login form built with `Input`/`PasswordInput`/`Field`; consumes `auditService`-style submit via `useAsyncAction`, applies server errors via `applyServerErrors`. |

### 16.2 Modified Files

| #   | Path                                     | Change                                                                                                                                                                                                   |
| --- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `src/shared/lib/api/axios.ts`            | Add `Accept: application/json` default; replace inline 401 block to call `normalizeError` + `handleUnauthorized()`; reject with normalized `ApiError`. Preserve request interceptor and instance config. |
| 2   | `src/shared/lib/api/index.ts`            | Re-export additions (`normalizeError`, `isApiError`, `handleUnauthorized`, `deduplicateRequest`).                                                                                                        |
| 3   | `src/shared/config/constants.ts`         | Add a small `SAFE_ERROR_CODES` allowlist (product-authored messages) and, if used, error message constants.                                                                                              |
| 4   | `src/shared/config/env.config.ts`        | (Optional) add `isMissingApiUrl` flag for a dev-only warning; keep `apiUrl` behavior.                                                                                                                    |
| 5   | `package.json`                           | Add direct dependencies: `zod`, `react-hook-form`, `@hookform/resolvers` (promote zod from transitive).                                                                                                  |
| 6   | `src/pages/auth/VoterLoginPage.tsx`      | Migrate to `LoginForm` (RHF + zod + ui components); pass voter auth flow; consume normalized errors.                                                                                                     |
| 7   | `src/pages/auth/ManagementLoginPage.tsx` | Migrate to the management variant; keep MFA handoff; consume normalized errors.                                                                                                                          |

### 16.3 Files Explicitly NOT Changed (preserved)

- `src/shared/stores/useAuthStore.ts` — preserved; store stays pure.
- `src/shared/components/auth/SessionRestorer.tsx`, `AuthGuard.tsx` — preserved.
- `src/routes/index.tsx`, `src/shared/utils/routes.ts` — preserved (used by `auth401`).
- `src/modules/auth/services/auth.service.ts` — preserved as-is; consumes `ApiError` via its callers only.
- **`shared/components/ui` form components are reused, not rewritten** (out of scope: they already support `error?: ReactNode`).

### 16.4 File Dependencies

- `axios.ts` → `normalize.ts`, `auth401.ts`, store (getState), envConfig.
- `auth401.ts` → store, `routes` util, `constants`. (No router import.)
- `normalize.ts` → `api.types.ts`. (No store/router imports.)
- `useAsyncAction.ts` → `normalize.ts` (error type), no client import (receives action factory).
- `map-validation-errors.ts` → `api.types.ts`. (ui-agnostic; no RHF import.)
- `apply-server-errors.ts` → `api.types.ts`, `map-validation-errors.ts`, RHF types (`UseFormSetError<FieldValues>`). RHF import is intentionally confined to this adapter + form components.
- `LoginForm.tsx` → `react-hook-form`, `@hookform/resolvers/zod`, `login.schema.ts`, ui components (`Input`, `PasswordInput`), `useAsyncAction`, `applyServerErrors`, auth service.
- All are within `shared/` + `modules/auth` + `pages/auth`, respecting layer rules (shared imports only shared; module imports shared; pages import modules/shared).

---

## 17. Implementation Steps

**Step 0 — Install form dependencies.** `npm install zod react-hook-form @hookform/resolvers` (promotes zod from transitive, adds RHF + resolver). Matches `ARCHITECTURE.md` target stack.

**Step 1 — Types.** Create `src/shared/types/api.types.ts` (`ApiError`, `ApiErrorType`, `FieldError`).

**Step 2 — Env hardening (optional).** Add `isMissingApiUrl` to `env.config.ts` if desired.

**Step 3 — Normalizer.** Create `src/shared/lib/api/normalize.ts` (`normalizeError`, `isApiError`). Include cancellation/timeout/network/business/http detection and sensitive-data stripping.

**Step 4 — 401 coordinator.** Create `src/shared/lib/api/auth401.ts` (`handleUnauthorized` single-flight).

**Step 5 — Wire the client.** Modify `src/shared/lib/api/axios.ts` to add the `Accept` default and to use the normalizer + `handleUnauthorized` in the response error interceptor. Handle cancellation markers first so canceled requests reject without side effects.

**Step 6 — Barrel.** Update `src/shared/lib/api/index.ts`.

**Step 7 — Dedupe utility.** Create `src/shared/lib/api/dedupe.ts`.

**Step 8 — Validation mapper + RHF adapter.** Create `src/shared/utils/map-validation-errors.ts` (ui-agnostic) and `src/shared/utils/apply-server-errors.ts` (RHF `setError` adapter). Both unit-testable; the RHF dependency stays only in the adapter.

**Step 9 — Async hook.** Create `src/shared/hooks/useAsyncAction.ts` (guard against duplicate submission; silent on cancellation).

**Step 10 — Constants.** Add `SAFE_ERROR_CODES` allowlist to `src/shared/config/constants.ts` (populated with codes confirmed from backend docs).

**Step 11 — Login schemas.** Create `src/modules/auth/schemas/login.schema.ts` with Zod schemas for voter and management login (`z.infer` types).

**Step 12 — LoginForm component.** Create `src/modules/auth/components/LoginForm.tsx` using RHF + `zodResolver`, the `ui` components (`Input`, `PasswordInput`, `Field`), `useAsyncAction` for the submit, and `applyServerErrors` for backend validation errors.

**Step 13 — Integrate auth pages.** Migrate `src/pages/auth/VoterLoginPage.tsx` and `ManagementLoginPage.tsx` to use `LoginForm`, preserving the MFA handoff (`ManagementLoginPage`) and normalized error consumption. Keep scope tight.

**Step 14 — Verify.**

```
npm run format && npm run lint && npm run build
```

---

## 18. Validation Strategy

### 18.1 Base URL & Environment

- `apiClient.defaults.baseURL === envConfig.apiUrl`.
- No URL hardcoded in `src/`.
- Dev warning (if added) appears only when `VITE_API_URL` missing.

### 18.2 Headers

- `Accept: application/json` default present; per-request header override still functions.

### 18.3 Token Injection

- No token → no `Authorization` header (public requests).
- Token present → `Authorization: Bearer <token>`.
- Token never logged.

### 18.4 Network / Timeout / Canceled

- Mock a no-response error → type `network`, generic message.
- Mock timeout (`ECONNABORTED`) → type `timeout`.
- Abort a request → type `canceled`, silent, no error state.

### 18.5 Business / Validation Errors

- Mock parsed backend body → `ApiError` with `status`, `code`, fields.
- `422` with `details[]` → `fields[]` populated; `mapApiValidationErrors` splits known vs. unknown.
- `message`-as-structure handled.

### 18.6 401 Handling

- Single 401 → store cleared, redirected via `roleLogin`.
- **Concurrent 401s** → only first performs clear+redirect; subsequent return `false`.

### 18.7 Session Cleanup & Role-Aware Redirect

- Voter 401 → `/login`; admin/auditor 401 → `/management/login`.

### 18.8 403 Handling

- 403 → `isForbidden=true`, session **preserved**, no redirect, no logout.

### 18.9 Request Dedup

- Two concurrent identical GETs → one underlying request; both callers get the result.
- Failure → entry removed; retry works.
- POST/PUT/PATCH/DELETE never deduplicated.

### 18.10 Duplicate Submission Prevention

- `useAsyncAction.run` while loading → returns without re-invoking.
- Login form submit button `isLoading` while submitting; RHF `handleSubmit` not re-entrant during loading.

### 18.10.1 RHF + Zod Integration

- Register fields wired to ui components (`error={errors.x?.message}` renders inline with `role="alert"`).
- `zodResolver` blocks invalid submit client-side before any HTTP call.
- `applyServerErrors` maps backend `422` fields into `setError` and root into `root.serverError`.

### 18.10.2 Field Mapping to ui Components

- `Input`/`PasswordInput`/`Select` receive `error` (string) → inline error rendered.
- `Checkbox` receives `error?: boolean` — message shown via `Field`/`Alert` beside it.
- Unknown fields surface at form root (visible, not silently dropped).

### 18.11 Cancellation

- Component unmount / rapid input change → abort; no notification; no state update after unmount.

### 18.12 Sensitive Data

- `ApiError` contains no `config`/`request`/`headers`/token fields.
- Console output logs type/status/code only.

### 18.13 Static & Build

- `npm run format` (Prettier, no manual formatting).
- `npm run lint` (ESLint flat config).
- `npm run build` (`tsc -b` type-check + `vite build`).

### 18.14 Tests (future, per `ARCHITECTURE.md` planned Jest setup)

- Unit-test `normalizeError`, `mapApiValidationErrors`, `applyServerErrors`, `deduplicateRequest`, `useAsyncAction`, `handleUnauthorized`, and `login.schema` when the test toolchain is installed. Place `*.test.ts` next to source files.

---

## 19. Final Notes / Dependencies / Limitations / Assumptions

### Backend Dependencies (must confirm)

1. The exact **error response shape** (`statusCode`/`error`/`message`/`timestamp`/`path`) and the **validation sub-structure** (`details: FieldError[]` vs. `errors: Record<field, string[]>` vs. other).
2. Whether **all backend modules** share the same error contract.
3. Whether the backend `message` fields are **user-safe / product-authored** (drives the allowlist).
4. Confirmation of **cookie-based auth** as primary (strongly implied by `withCredentials:true` and stateless `SessionRestorer`), with JWT bearer as the MFA secondary path.
5. CORS must permit `withCredentials` from the web origin (backend).

### Assumptions (documented, not verified in repo)

- The task's example error structure is treated as a **default assumption** until confirmed.
- The `message` field may be a string; if a structured `message`/`details` is discovered, the normalizer is extended accordingly.
- **Zod/React Hook Form are installed by this task** as direct dependencies (per §4.3.1). TanStack Query is **not** installed and is **not** assumed available for the HTTP layer; the mapper/adapters are library-agnostic where possible.
- Field-key normalization (`snake_case` → `camelCase`, prefix stripping) is **off by default** until the backend naming convention is confirmed.

### Limitations

- The plan intentionally does **not** implement feature services/pages for data modules (none exist yet).
- No test framework is installed yet; the plan lists validation to run once Jest is added per `ARCHITECTURE.md`.
- The error allowlist and any snake→camel field normalization are placeholders pending backend confirmation.
- The `ui` form components are **reused as-is** (no new props are added even where `error?: boolean` is limiting, e.g. `Checkbox`); this keeps the change scoped.

### Key Decisions Summary

1. **Extend**, not replace, the existing `apiClient`.
2. **Single normalized `ApiError`** consumed everywhere; features never see raw Axios errors.
3. **401** → idempotent single-flight clear+redirect; **403** → preserve session.
4. **Dedupe only** safe GETs; **cancel** only where justified (search/leftmost-latest/unmount); never both together.
5. **Async state** via `useAsyncAction` (reusable), kept out of the HTTP client.
6. **Security:** strip sensitive data at normalization, no token/header logging, allowlist user-safe messages, `window.location` redirect to avoid router coupling.
