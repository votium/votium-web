# Session Management and Authentication Context — Votium Web

---

## 1. Overview

### Objective

Implement a global authentication and session state using Zustand, shared across both application portals (voter and management), that handles login, session restoration, logout, and role-based access control.

### Scope

This plan covers:

- Zustand installation and store creation for authentication state.
- Replacing the hardcoded `useAuth` stub with a real store-backed hook.
- Defining the Axios HTTP client with JWT interceptors.
- Defining authentication service functions (login, logout, session restoration).
- Login page integration with the authentication service.
- Session restoration on application load.
- Logout from both portals.
- Route guard integration with the real authentication state.

### Relationship Between Authentication State and Both Portals

A single Zustand store (`useAuthStore`) holds the authentication state for the entire application. Both the voter portal and the management portal read from and write to this same store. There is no portal-specific authentication state. The `AuthGuard` and `PublicOnlyGuard` components already consume `useAuth()`, which will be rewired to read from the Zustand store instead of returning hardcoded values.

### Role of Zustand

Zustand provides the global client-side state for:

- The authenticated user object.
- The authentication status (`unknown`, `authenticated`, `unauthenticated`).
- The JWT token.
- Session restoration state.
- Actions for login, logout, and session initialization.

Zustand does **not** handle server state (TanStack Query's responsibility when installed), form state, or local component state.

---

## 2. Current Project Analysis

### 2.1 Current Authentication Implementation

**What exists:**

- `src/shared/types/auth.types.ts` — Defines `UserRole`, `AuthUser`, `AuthStatus`, and `AuthSession` types. These are sufficient for the initial implementation.
- `src/shared/hooks/useAuth.ts` — A hardcoded stub returning `{ user: { id: '1', role: 'admin' }, status: 'authenticated' }`. This must be replaced to read from the Zustand store.
- `src/shared/components/auth/AuthGuard.tsx` — Fully functional guard components (`AuthGuard` and `PublicOnlyGuard`) that consume `useAuth()` and handle the `unknown`, `authenticated`, and `unauthenticated` states with appropriate redirects. These do not need structural changes, only to consume the real hook.
- `src/shared/components/auth/index.ts` — Barrel export for guard components.
- `src/shared/config/constants.ts` — Route constants (`ROUTES`) and role constants (`USER_ROLES`).
- `src/shared/utils/routes.ts` — `roleHome(role)` utility that maps a user role to the appropriate home route.

**What does NOT exist:**

- `src/shared/stores/` directory — Does not exist. Must be created.
- `useAuthStore` — Referenced in `docs/ARCHITECTURE.md` as a target, but not implemented.
- `useAppStore` — Referenced in `docs/ARCHITECTURE.md` as a target, but not implemented (out of scope for this plan).
- `src/shared/lib/api/axios.ts` — Does not exist. The API client must be created.
- `src/shared/lib/api/queryClient.ts` — Does not exist (out of scope, TanStack Query is not yet installed).
- Login API calls — The login pages are pure UI stubs with `onSubmit={(e) => e.preventDefault()}`.
- Token handling — No `localStorage`, `sessionStorage`, `cookie`, or `Authorization` header usage anywhere.
- Session restoration — No mechanism exists.
- Logout — No logout functionality exists anywhere.

### 2.2 Existing Login Flows

- `src/pages/auth/VoterLoginPage.tsx` — UI-only form (email + password) with `onSubmit={(e) => e.preventDefault()}`. No API call, no state management.
- `src/pages/auth/ManagementLoginPage.tsx` — Same UI-only pattern. No API call.
- Both pages use plain `<label>` and `<input>` elements without React Hook Form (RHF is not installed).

### 2.3 Existing API Infrastructure

**None.** `src/shared/lib/` does not exist. There is no Axios instance, no request/response interceptors, no base URL configuration, and no error handling middleware.

The `envConfig` at `src/shared/config/env.config.ts` exposes `envConfig.apiUrl` (from `VITE_API_URL`), which will be used as the Axios `baseURL`.

### 2.4 Existing Token Handling

**None.** No token is stored, read, or attached to requests anywhere in the codebase.

### 2.5 Existing Session Persistence

**None.** No `localStorage`, `sessionStorage`, or cookie usage exists.

### 2.6 Existing User Types

`src/shared/types/auth.types.ts`:

```ts
export type UserRole = 'voter' | 'admin' | 'auditor'

export interface AuthUser {
  id: string
  role: UserRole
}

export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'

export interface AuthSession {
  user: AuthUser | null
  status: AuthStatus
}
```

These types are sufficient for the initial implementation. If the backend returns additional fields (e.g., `name`, `email`), the `AuthUser` interface should be extended at that point. No role-specific discriminated unions are needed unless the backend returns fundamentally different data shapes per role.

### 2.7 Existing Role Definitions

`src/shared/config/constants.ts`:

```ts
export const USER_ROLES = {
  voter: 'voter',
  admin: 'admin',
  auditor: 'auditor',
} as const
```

The `ADMIN_ONLY_MANAGEMENT_PAGES` array restricts the Settings page to admins. This pattern is already used by `ManagementSidebar` and does not need changes.

### 2.8 Existing Routing and Route Protection

- `src/routes/index.tsx` — Fully implemented with `createBrowserRouter`. All routes are defined with lazy loading.
- Public routes use `PublicOnlyGuard` to redirect authenticated users.
- Voter portal routes use `VoterLayout` which wraps content in `AuthGuard` with `allowedRoles={[USER_ROLES.voter]}`.
- Management routes use `ManagementLayout` which wraps content in `AuthGuard` with `allowedRoles={[USER_ROLES.admin, USER_ROLES.auditor]}`.
- Route constants are centralized in `ROUTES`.

### 2.9 Existing Global State Patterns

**None implemented.** The `src/shared/stores/` directory does not exist. `docs/ARCHITECTURE.md` specifies the target pattern:

- Zustand stores with `devtools` and `persist` middleware.
- `useAuthStore` for authentication (persist `user` and `token` in localStorage).
- `useAppStore` for theme/sidebar (persist `theme` in localStorage).

### 2.10 Zustand Availability

**Zustand is NOT installed.** It is listed in `docs/ARCHITECTURE.md` as a target dependency (version 5.x) but is not present in `package.json`. It must be installed before implementation.

### 2.11 Existing Logout Implementation

**None.** No logout button, function, or API call exists anywhere in the codebase.

### 2.12 Existing Error Handling

**None specific to authentication.** There is no global error boundary component (the `src/shared/components/error/` directory does not exist). The `LazilyLoaded` component provides a basic `LoadingFallback` for Suspense.

### 2.13 Backend Dependencies (Unknown)

The following backend endpoints are assumed but **not verified** from the current codebase:

- **Login endpoint** — `POST /auth/login` (or similar). Expected to accept email/password and return a JWT token and user data.
- **Session validation endpoint** — `GET /auth/me` (or similar). Expected to return the authenticated user's data given a valid token.
- **Logout endpoint** — `POST /auth/logout` (or similar). Expected to invalidate the server-side session or token.
- **Password recovery endpoint** — `POST /auth/recover` (or similar). Out of scope for this plan.

**These must be confirmed with the backend team or API documentation before implementation.** If the backend uses cookie-based authentication (HttpOnly cookies), the token handling strategy changes significantly. The plan assumes JWT-based authentication with explicit token handling unless the backend confirms otherwise.

---

## 3. Authentication and Session State Model

### 3.1 State Required by the Application

The Zustand auth store must manage:

| State field | Type               | Description                                                    |
| ----------- | ------------------ | -------------------------------------------------------------- |
| `user`      | `AuthUser \| null` | The authenticated user object, or `null` if not authenticated. |
| `token`     | `string \| null`   | The JWT access token, or `null` if not authenticated.          |
| `status`    | `AuthStatus`       | One of `'unknown'`, `'authenticated'`, `'unauthenticated'`.    |

### 3.2 Current User Representation

```ts
export interface AuthUser {
  id: string
  role: UserRole
}
```

This is the minimal representation. If the backend returns additional fields (name, email, etc.), extend this interface:

```ts
export interface AuthUser {
  id: string
  role: UserRole
  name?: string
  email?: string
}
```

Only add fields that the backend actually returns. Do not add speculative fields.

### 3.3 Role Representation

Roles are represented by the `UserRole` union type:

```ts
export type UserRole = 'voter' | 'admin' | 'auditor'
```

The `USER_ROLES` constant object provides runtime role values:

```ts
export const USER_ROLES = {
  voter: 'voter',
  admin: 'admin',
  auditor: 'auditor',
} as const
```

Both portals share the same role type. The distinction between portals is handled by routing and layout guards, not by separate role systems.

### 3.4 Role-Specific User Types

**Not necessary at this time.** The current backend contract (as far as can be determined from the frontend) uses a single `AuthUser` shape for all roles. If the backend returns fundamentally different data structures per role, discriminated unions can be introduced later:

```ts
// Only if needed in the future:
type AuthUser = VoterUser | AdminUser | AuditorUser
```

The initial implementation uses a single `AuthUser` interface with `role` as the discriminator field.

### 3.5 Authentication Status

```ts
export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'
```

- `'unknown'` — The application has not yet determined whether a session exists. This is the initial state on page load. Guards show a loading indicator.
- `'authenticated'` — A valid session exists. The user object is populated.
- `'unauthenticated'` — No valid session exists. The user is redirected to login.

### 3.6 State Transitions

```
Page load / App init
  → status: 'unknown'
  → Session restoration attempt (GET /auth/me)
    → success: status: 'authenticated', user: {...}
    → failure: status: 'unauthenticated', user: null

Login
  → status: 'unknown' (temporary, during API call)
  → success: status: 'authenticated', user: {...}, token: '...'
  → failure: status: 'unauthenticated'

Logout
  → status: 'unauthenticated', user: null, token: null

Token expired / 401 response
  → status: 'unauthenticated', user: null, token: null
```

---

## 4. Zustand Store Strategy

### 4.1 Store Location

Following the conventions in `docs/ARCHITECTURE.md` and the naming pattern `useXStore.ts`:

```
src/shared/stores/useAuthStore.ts
```

### 4.2 State Managed by the Store

```ts
interface AuthState {
  user: AuthUser | null
  token: string | null
  status: AuthStatus
}
```

### 4.3 Actions Exposed by the Store

| Action       | Parameters                      | Description                                                                                                                    |
| ------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `setAuth`    | `user: AuthUser, token: string` | Sets the authenticated user and token. Sets status to `'authenticated'`. Called after successful login or session restoration. |
| `clearAuth`  | none                            | Resets user to `null`, token to `null`, status to `'unauthenticated'`. Called after logout or 401 response.                    |
| `setLoading` | none                            | Sets status to `'unknown'`. Used at the start of session restoration.                                                          |
| `getUser`    | none                            | Returns the current user object (derived from state).                                                                          |

### 4.4 Store Initialization

The store is created using `create` from Zustand with `devtools` middleware:

```ts
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { AuthUser, AuthStatus } from '@/shared/types/auth.types'

interface AuthState {
  user: AuthUser | null
  token: string | null
  status: AuthStatus
  setAuth: (user: AuthUser, token: string) => void
  clearAuth: () => void
  setLoading: () => void
}

export const useAuthStore = create<AuthState>()(
  devtools(
    (set) => ({
      user: null,
      token: null,
      status: 'unknown',
      setAuth: (user, token) =>
        set({ user, token, status: 'authenticated' }, false, 'setAuth'),
      clearAuth: () =>
        set(
          { user: null, token: null, status: 'unauthenticated' },
          false,
          'clearAuth',
        ),
      setLoading: () => set({ status: 'unknown' }, false, 'setLoading'),
    }),
    { name: 'auth-store' },
  ),
)
```

### 4.5 Persistence Middleware — Decision

**Do NOT use Zustand's `persist` middleware for the auth store.**

Reasons:

1. **Security.** Persisting the JWT token in `localStorage` via Zustand's `persist` middleware exposes it to XSS attacks and makes it available to any JavaScript running on the page.
2. **`docs/ARCHITECTURE.md` mentions `persist`** for the auth store, but this must be overridden by the security analysis in this plan. The architecture document does not account for the security implications.
3. **Session restoration via API** is the correct approach. The application should call a "current user" endpoint on load to validate the session, not rely on client-side persisted token data.
4. **If the backend uses HttpOnly cookies**, the token is never accessible to JavaScript, making `persist` irrelevant.

**Alternative approach for session restoration:**

- On application load, call `GET /auth/me` (the session validation endpoint).
- If the backend uses HttpOnly cookies, the browser sends the cookie automatically. No token needs to be stored client-side.
- If the backend returns a JWT, store it in memory only (in the Zustand store, which lives in JavaScript memory). On page reload, the session must be validated by calling the API. If the backend uses short-lived access tokens with refresh tokens, the refresh token could be stored in an HttpOnly cookie managed by the backend.

**If the backend does NOT support HttpOnly cookies and requires explicit JWT handling:**

- Store the token in `sessionStorage` (not `localStorage`) as a secondary option. `sessionStorage` is cleared when the tab is closed, reducing the window of exposure.
- The Zustand store holds the token in memory during the session.
- On page reload, the token is read from `sessionStorage` to make the session validation API call.

**This decision depends on the backend's authentication mechanism and must be confirmed before implementation.**

### 4.6 Component Consumption Strategy

The `useAuth` hook at `src/shared/hooks/useAuth.ts` will be updated to read from the Zustand store:

```ts
import { useAuthStore } from '@/shared/stores/useAuthStore'

export function useAuth() {
  return useAuthStore((state) => ({
    user: state.user,
    status: state.status,
  }))
}
```

This preserves the existing `useAuth()` return shape (`AuthSession`) so that `AuthGuard`, `PublicOnlyGuard`, `ManagementLayout`, `ManagementSidebar`, and any other consumer continues to work without changes.

Components that need the token (e.g., for manual API calls) can use `useAuthStore` directly. Most components should only need `useAuth()`.

### 4.7 Store Reset Behavior

The `clearAuth` action resets the entire auth state. It is called:

- After a successful logout API call.
- When a 401 response is received from the API client interceptor.
- When session restoration fails.

The `clearAuth` action only resets the Zustand store state. If tokens are persisted in `sessionStorage`, `clearAuth` should also clear `sessionStorage` (see §5).

### 4.8 Interaction with Authentication Services

The Zustand store does **not** contain API call logic. The flow is:

```
Login page → authService.login() → Zustand store.setAuth()
Session init → authService.getCurrentUser() → Zustand store.setAuth() or store.clearAuth()
Logout → authService.logout() → store.clearAuth()
```

The service functions call the API and then update the store. The store is a pure state container.

---

## 5. Token and Session Storage Strategy

### 5.1 Token Handling

The application must support two possible backend authentication mechanisms. The implementation should be designed to accommodate either:

**Option A: HttpOnly Cookie Authentication (Recommended)**

- The backend sets an HttpOnly, Secure, SameSite cookie on successful login.
- The browser automatically sends the cookie with every request.
- No token is stored in JavaScript-accessible storage.
- The Axios client does not need to attach an `Authorization` header.
- Session restoration works by calling `GET /auth/me` — the browser sends the cookie automatically.
- Logout calls `POST /auth/logout` — the backend clears the cookie.

**Option B: JWT Bearer Token Authentication**

- The backend returns a JWT in the login response body.
- The token is stored in the Axios client's in-memory state (the Zustand store).
- The Axios request interceptor attaches `Authorization: Bearer <token>` to every request.
- On page reload, the token is lost from memory. Session restoration requires the token to be retrievable.
- If no refresh token mechanism exists, the user must log in again on every page reload.
- If a refresh token exists, it should be stored in an HttpOnly cookie (backend-managed) or `sessionStorage` as a fallback.

### 5.2 Proposed Strategy

**Assume Option A (HttpOnly cookie) as the primary strategy, with Option B as fallback.**

The Axios client should be configured to:

1. Send requests with `withCredentials: true` (to include cookies).
2. Optionally attach `Authorization: Bearer <token>` if a token is present in the Zustand store (for Option B compatibility).
3. Handle 401 responses by clearing auth state and redirecting to login.

This dual approach works for both backend mechanisms:

- If the backend uses cookies, the `Authorization` header is ignored, and the cookie handles authentication.
- If the backend uses JWT, the `Authorization` header provides the token, and the cookie is not used.

### 5.3 Sensitive Data Persistence

- **Do NOT use `localStorage`** for tokens. `localStorage` persists across tabs and sessions, is accessible to any JavaScript on the page (XSS risk), and is never automatically cleared.
- **Prefer HttpOnly cookies** managed entirely by the backend.
- **If explicit token storage is required**, use `sessionStorage` as the least-bad JavaScript-accessible option.
- **Never store tokens in Zustand's `persist` middleware** without understanding the security implications.
- **Never log tokens** to the console or any logging mechanism.

### 5.4 HTTP Authentication Integration

The Axios client (`src/shared/lib/api/axios.ts`) will:

```ts
import axios from 'axios'
import { envConfig } from '@/shared/config/env.config'
import { useAuthStore } from '@/shared/stores/useAuthStore'

export const apiClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 10_000,
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clearAuth()
      window.location.replace(ROUTES.public.voterLogin)
      // Note: Redirect destination should depend on context.
      // See §7 for the full logout/redirect strategy.
    }
    return Promise.reject(error)
  },
)
```

**Important:** The 401 interceptor should redirect to the appropriate login page based on context. See §7 for the redirect strategy. A simple implementation is to always redirect to the voter login, since the `PublicOnlyGuard` on login pages will handle redirecting already-authenticated users.

### 5.5 Why This Strategy Is Appropriate

- It works with both cookie-based and JWT-based backends.
- It does not persist sensitive tokens in JavaScript-accessible storage by default.
- It leverages the browser's built-in cookie security (HttpOnly, Secure, SameSite).
- It uses the Zustand store as an in-memory cache of the authenticated user, not as a persistence layer.
- It follows the existing architecture's pattern of Axios interceptors for auth.

---

## 6. Session Restoration Strategy

### 6.1 When Session Restoration Occurs

Session restoration occurs once, when the application first loads (i.e., when `App.tsx` mounts). It does not repeat during the session.

### 6.2 Application Initialization Flow

```
1. App.tsx mounts → RouterProvider renders
2. Zustand store initial state: { user: null, token: null, status: 'unknown' }
3. A SessionRestorer component (or equivalent) calls authService.getCurrentUser()
4. If the API call succeeds (200):
   → store.setAuth(user, token_if_returned)
   → status becomes 'authenticated'
5. If the API call fails (401 or network error):
   → store.clearAuth()
   → status becomes 'unauthenticated'
6. AuthGuard and PublicOnlyGuard now have a definitive status and render accordingly
```

### 6.3 Session Restoration Component

A `SessionRestorer` component (or `AuthProvider` wrapper) should be placed in `App.tsx`, wrapping the `RouterProvider`. This component:

1. Calls the session validation endpoint on mount.
2. Updates the Zustand store based on the response.
3. Renders `null` (or a full-screen loading indicator) while the check is in progress.
4. Once the check completes, renders the `RouterProvider`.

```tsx
// src/App.tsx (proposed structure)
import { SessionRestorer } from '@/shared/components/auth/SessionRestorer'

export default function App() {
  return (
    <SessionRestorer>
      <RouterProvider router={router} />
    </SessionRestorer>
  )
}
```

**Alternative approach:** Instead of a wrapper component, the session restoration logic could run in `main.tsx` before rendering. However, a component-based approach is more testable and follows React conventions.

### 6.4 How the Application Validates an Existing Session

The `sessionService.getCurrentUser()` function calls `GET /auth/me` (or the equivalent endpoint). If the backend uses cookies, no token needs to be sent explicitly. If the backend uses JWT, the Axios interceptor attaches the token from the store (if present).

### 6.5 How the Current User Is Restored

On a successful `GET /auth/me` response, the backend returns user data. The service function maps this to an `AuthUser` object and calls `store.setAuth(user, token)`.

### 6.6 How the Zustand Store Is Updated

- Success: `store.setAuth(user, token)` → status becomes `'authenticated'`.
- Failure: `store.clearAuth()` → status becomes `'unauthenticated'`.

### 6.7 How Loading State Is Handled

While session restoration is in progress, the store status is `'unknown'` (the initial state). The `AuthGuard` already handles this case by showing a `LoadingFallback` component. No changes to `AuthGuard` are needed.

### 6.8 How Invalid Sessions Are Handled

If `GET /auth/me` returns 401 or a network error:

- `store.clearAuth()` is called.
- Status becomes `'unauthenticated'`.
- `AuthGuard` redirects to the appropriate login page.
- `PublicOnlyGuard` allows rendering the login page.

### 6.9 Preventing Route Flickering

The `SessionRestorer` component blocks rendering of `RouterProvider` until session restoration completes. This means:

- The user sees a loading indicator (or blank screen) during restoration.
- Once restoration completes, the router renders with a definitive auth status.
- No flickering between login and protected pages occurs.

**This is the key architectural decision.** By blocking router rendering, we avoid the race condition where routes render before the auth state is resolved.

### 6.10 Distinguishing Between States

| State                   | Store `status`      | Guard behavior          | UI                |
| ----------------------- | ------------------- | ----------------------- | ----------------- |
| Restoration in progress | `'unknown'`         | `LoadingFallback` shown | Loading indicator |
| Authenticated           | `'authenticated'`   | Children rendered       | Portal content    |
| Unauthenticated         | `'unauthenticated'` | Redirect to login       | Login page        |

---

## 7. Logout Strategy

### 7.1 How Logout Is Initiated

Logout must be accessible from both portals. The implementation requires:

- A logout button in the voter portal header/nav (`VoterLayout`).
- A logout button in the management portal header/nav (`ManagementLayout`).

Both call the same `authService.logout()` function.

### 7.2 Backend Logout Flow

When available:

1. Call `POST /auth/logout` (or equivalent) to invalidate the server-side session.
2. If the backend uses cookies, the response clears the cookie.
3. If the backend uses JWT, the token is simply discarded client-side (JWTs are stateless; the backend may maintain a revocation list).

### 7.3 Local Authentication State Clearing

After the backend call (regardless of success or failure):

1. `useAuthStore.getState().clearAuth()` — Resets the Zustand store.
2. If `sessionStorage` contains a token, clear it: `sessionStorage.removeItem('auth_token')`.
3. Clear any TanStack Query cache if applicable (out of scope for now).

### 7.4 Logout Failure Handling

If the backend logout call fails (network error, 500, etc.):

- Still clear the local auth state. The user's session on the client side must be terminated regardless of backend status.
- Optionally show a toast/notification informing the user that server-side logout failed (non-blocking).
- Redirect to the login page.

### 7.5 Login Destination After Logout

The redirect destination depends on the user's role:

- **Voter** → `ROUTES.public.voterLogin` (`/login`)
- **Admin or Auditor** → `ROUTES.public.managementLogin` (`/management/login`)

The `roleHome()` utility maps roles to portal home pages, but after logout we need a mapping to login pages. Add a `roleLogin()` utility:

```ts
// src/shared/utils/routes.ts
export function roleLogin(role: UserRole): string {
  if (role === USER_ROLES.voter) {
    return ROUTES.public.voterLogin
  }
  return ROUTES.public.managementLogin
}
```

However, at logout time the user's role is still available from the store (before `clearAuth()` is called). The logout flow:

1. Read `user.role` from the store.
2. Call `authService.logout()`.
3. Call `store.clearAuth()`.
4. Navigate to `roleLogin(role)`.

### 7.6 Use of Centralized Route Constants

All redirect paths use `ROUTES` constants. No hardcoded paths.

---

## 8. Routing Integration

### 8.1 Public Routes

Public routes (`/login`, `/login/recover`, `/management/login`, `/management/login/recover`) are wrapped in `PublicOnlyGuard`. This guard:

- Shows a loading indicator while `status === 'unknown'`.
- Redirects authenticated users to `roleHome(user.role)`.
- Renders the login page for unauthenticated users.

No changes needed to this logic. The guard reads from `useAuth()`, which will now return real data from the Zustand store.

### 8.2 Protected Voter Routes

Protected voter routes use `VoterLayout`, which wraps content in `AuthGuard` with `allowedRoles={[USER_ROLES.voter]}` and `redirectTo={ROUTES.public.voterLogin}`.

- Unauthenticated users → redirected to `/login`.
- Non-voter users (admin/auditor) → redirected to `/login`.
- Voters → portal content rendered.

### 8.3 Protected Management Routes

Protected management routes use `ManagementLayout`, which wraps content in `AuthGuard` with `allowedRoles={[USER_ROLES.admin, USER_ROLES.auditor]}` and `redirectTo={ROUTES.public.managementLogin}`.

- Unauthenticated users → redirected to `/management/login`.
- Voters → redirected to `/management/login`.
- Admins/Auditors → management portal content rendered.

### 8.4 Role-Based Access Control

Within the management portal, the `ManagementSidebar` conditionally shows the Settings link only for admins:

```ts
const isAdmin = role === USER_ROLES.admin
```

This pattern does not need changes.

### 8.5 Login Redirects

After successful login, the redirect depends on the user's role:

- **Voter** → `ROUTES.protected.voter.index` (`/portal`)
- **Admin** → `ROUTES.protected.management.dashboard` (`/management`)
- **Auditor** → `ROUTES.protected.management.dashboard` (`/management`)

Use `roleHome(user.role)` for the redirect.

### 8.6 Logout Redirects

After logout, redirect to the role-appropriate login page (see §7.5).

### 8.7 Unauthorized Portal Access

If a voter navigates to `/management`, `AuthGuard` in `ManagementLayout` detects the role mismatch and redirects to `/management/login`. If an admin navigates to `/portal`, `AuthGuard` in `VoterLayout` detects the role mismatch and redirects to `/login`.

This logic already works in the existing `AuthGuard` implementation.

### 8.8 Authentication Logic Duplication

There is **no duplication** of authentication logic between portals. Both portals:

1. Read from the same `useAuth()` hook.
2. Use the same `AuthGuard` component.
3. Share the same Zustand store.
4. Use the same role constants.

The only differences are the `allowedRoles` and `redirectTo` props passed to `AuthGuard` by each layout.

---

## 9. Security Considerations

### 9.1 Token Storage

| Storage mechanism   | Risk level | Recommendation                                                                                                        |
| ------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| HttpOnly cookie     | Low        | **Preferred.** Managed by the backend. Not accessible to JavaScript.                                                  |
| `sessionStorage`    | Medium     | Acceptable fallback for JWT if cookies are not supported. Cleared on tab close.                                       |
| `localStorage`      | High       | **Do not use.** Persists across sessions, accessible to any JS (XSS), never auto-cleared.                             |
| Zustand `persist`   | High       | **Do not use** for auth state. Same risks as `localStorage` since it uses `localStorage` under the hood.              |
| In-memory (Zustand) | Low        | Token lives only in JavaScript memory. Lost on page reload. Acceptable if backend supports cookies or refresh tokens. |

### 9.2 XSS Risks

- If the token is stored in `localStorage` or `sessionStorage`, any XSS vulnerability exposes the token.
- HttpOnly cookies mitigate this — JavaScript cannot read HttpOnly cookies.
- The application should implement Content Security Policy (CSP) headers (backend/nginx responsibility).
- User input should be sanitized/escaped (React handles this by default).

### 9.3 CSRF Risks

- Cookie-based authentication is vulnerable to CSRF.
- The backend should implement CSRF protection (e.g., SameSite cookies, CSRF tokens).
- The frontend should use `withCredentials: true` for cookie-based auth.
- If the backend uses JWT in `Authorization` header, CSRF is not a concern (headers are not auto-sent by browsers).

### 9.4 Browser Storage Risks

- Any data in `localStorage` or `sessionStorage` is accessible via browser DevTools.
- Sensitive data (tokens, passwords) should never be stored in browser storage if avoidable.
- The application should not store personally identifiable information (PII) in browser storage.

### 9.5 Sensitive Data Persistence

- The Zustand store holds the token in memory only (no persistence middleware).
- The `AuthUser` object (id, role) is not sensitive and can be stored.
- The JWT token is sensitive and must not be logged, persisted unnecessarily, or exposed.

### 9.6 Token Expiration

- JWTs have an expiration time. The backend should enforce this.
- When a token expires, the next API call returns 401.
- The Axios response interceptor catches 401 and clears auth state.
- If refresh tokens are supported, the interceptor should attempt a refresh before clearing auth (out of scope for initial implementation).

### 9.7 Session Invalidation

- The backend should invalidate sessions on logout.
- If the backend does not support session invalidation, the frontend can only clear local state.
- Session invalidation is a **backend responsibility**, not a frontend one.

### 9.8 Logging and Debugging

- **Never log tokens** to `console.log`, `console.error`, or any logging mechanism.
- Zustand's `devtools` middleware shows state in Redux DevTools. The token field will be visible there in development. This is acceptable for development but should be noted.
- In production, ensure that error reporting services (e.g., Sentry) do not capture auth tokens from state.

### 9.9 Frontend Limitations

The frontend **cannot** fully secure authentication. Backend responsibilities include:

- Enforcing token expiration.
- Invalidating sessions on logout.
- Rate limiting login attempts.
- Implementing CSRF protection for cookie-based auth.
- Setting HttpOnly, Secure, SameSite flags on auth cookies.
- Validating tokens on every request.
- Returning appropriate HTTP status codes (401, 403).

### 9.10 Backend Dependencies

| Dependency                                   | Status      | Impact                                                 |
| -------------------------------------------- | ----------- | ------------------------------------------------------ |
| Login endpoint (`POST /auth/login`)          | **Unknown** | Required. Must return token and/or set cookie.         |
| Session validation endpoint (`GET /auth/me`) | **Unknown** | Required for session restoration.                      |
| Logout endpoint (`POST /auth/logout`)        | **Unknown** | Required for server-side session invalidation.         |
| HttpOnly cookie support                      | **Unknown** | Determines token storage strategy.                     |
| Refresh token mechanism                      | **Unknown** | Would improve session persistence across page reloads. |
| CORS configuration                           | **Unknown** | Must allow `withCredentials: true` requests.           |

**All backend dependencies must be confirmed before implementation begins.**

---

## 10. File-by-File Implementation Plan

### 10.1 New Files

| #   | File path                                        | Purpose                                                      |
| --- | ------------------------------------------------ | ------------------------------------------------------------ |
| 1   | `src/shared/stores/useAuthStore.ts`              | Zustand authentication store                                 |
| 2   | `src/shared/lib/api/axios.ts`                    | Axios instance with interceptors                             |
| 3   | `src/shared/lib/api/index.ts`                    | Barrel export for API client                                 |
| 4   | `src/modules/auth/services/auth.service.ts`      | Authentication API functions (login, logout, getCurrentUser) |
| 5   | `src/modules/auth/services/index.ts`             | Barrel export for auth services                              |
| 6   | `src/modules/auth/types/auth.dto.ts`             | API request/response types for auth endpoints                |
| 7   | `src/modules/auth/types/index.ts`                | Barrel export for auth types                                 |
| 8   | `src/modules/auth/mappers/auth.mapper.ts`        | Mapper from auth DTOs to `AuthUser` domain type              |
| 9   | `src/modules/auth/mappers/index.ts`              | Barrel export for auth mappers                               |
| 10  | `src/modules/auth/index.ts`                      | Barrel export for auth module                                |
| 11  | `src/shared/components/auth/SessionRestorer.tsx` | Component that validates session on app mount                |

### 10.2 Modified Files

| #   | File path                                            | Purpose                                            |
| --- | ---------------------------------------------------- | -------------------------------------------------- |
| 1   | `src/shared/hooks/useAuth.ts`                        | Replace hardcoded stub with Zustand store selector |
| 2   | `src/shared/utils/routes.ts`                         | Add `roleLogin(role)` utility                      |
| 3   | `src/shared/config/constants.ts`                     | Add `API_ENDPOINTS` constants for auth endpoints   |
| 4   | `src/App.tsx`                                        | Wrap `RouterProvider` with `SessionRestorer`       |
| 5   | `src/shared/components/layouts/VoterLayout.tsx`      | Add logout button                                  |
| 6   | `src/shared/components/layouts/ManagementLayout.tsx` | Add logout button                                  |
| 7   | `src/pages/auth/VoterLoginPage.tsx`                  | Integrate with auth service for real login         |
| 8   | `src/pages/auth/ManagementLoginPage.tsx`             | Integrate with auth service for real login         |

### 10.3 Detailed File Responsibilities

#### `src/shared/stores/useAuthStore.ts` (NEW)

- Create Zustand store with `devtools` middleware.
- State: `user`, `token`, `status`.
- Actions: `setAuth`, `clearAuth`, `setLoading`.
- No persistence middleware.
- No API calls inside the store.

#### `src/shared/lib/api/axios.ts` (NEW)

- Create Axios instance with `baseURL` from `envConfig.apiUrl`.
- Set `timeout: 10_000`.
- Set `withCredentials: true` (for cookie-based auth).
- Request interceptor: attach `Authorization: Bearer <token>` from Zustand store if token exists.
- Response interceptor: on 401, call `store.clearAuth()` and redirect to login.
- Export `apiClient`.

#### `src/shared/lib/api/index.ts` (NEW)

- Re-export `apiClient`.

#### `src/modules/auth/services/auth.service.ts` (NEW)

- `login(credentials: LoginCredentials): Promise<AuthUser>` — Calls `POST /auth/login`, maps response to `AuthUser`, returns user data. The token is handled separately (cookie or response body).
- `logout(): Promise<void>` — Calls `POST /auth/logout`. Catches errors silently (local state is always cleared).
- `getCurrentUser(): Promise<AuthUser>` — Calls `GET /auth/me`. Returns user data if session is valid. Throws on 401.

#### `src/modules/auth/types/auth.dto.ts` (NEW)

- `LoginRequestDTO` — `{ email: string; password: string }`
- `LoginResponseDTO` — `{ token?: string; user: UserDTO }` (token optional depending on backend mechanism)
- `UserDTO` — `{ id: string; role: UserRole; ... }` (additional fields as returned by backend)

#### `src/modules/auth/mappers/auth.mapper.ts` (NEW)

- `toAuthUser(dto: UserDTO): AuthUser` — Maps API user data to the domain `AuthUser` type.

#### `src/shared/components/auth/SessionRestorer.tsx` (NEW)

- Renders children only after session restoration completes.
- On mount, calls `authService.getCurrentUser()`.
- On success: `store.setAuth(user, token)`.
- On failure: `store.clearAuth()`.
- While in progress: renders a full-screen loading indicator.
- Uses a `useState` to track whether restoration is complete.

#### `src/shared/hooks/useAuth.ts` (MODIFY)

- Replace hardcoded return with `useAuthStore` selector.
- Return shape remains `{ user, status }` matching `AuthSession`.

#### `src/shared/utils/routes.ts` (MODIFY)

- Add `roleLogin(role: UserRole): string` function.

#### `src/shared/config/constants.ts` (MODIFY)

- Add `API_ENDPOINTS` object with auth-related endpoints.

#### `src/App.tsx` (MODIFY)

- Import and wrap `RouterProvider` with `SessionRestorer`.

#### `src/shared/components/layouts/VoterLayout.tsx` (MODIFY)

- Add a logout button/link in the header area.
- The button calls `authService.logout()` then `store.clearAuth()` then navigates to `ROUTES.public.voterLogin`.

#### `src/shared/components/layouts/ManagementLayout.tsx` (MODIFY)

- Add a logout button in the header area.
- Same flow as VoterLayout.

#### `src/pages/auth/VoterLoginPage.tsx` (MODIFY)

- Add state management for email and password inputs.
- On form submit, call `authService.login(credentials)`.
- On success, call `store.setAuth(user, token)` and navigate to `roleHome(user.role)`.
- On failure, display error message.

#### `src/pages/auth/ManagementLoginPage.tsx` (MODIFY)

- Same pattern as VoterLoginPage but for management credentials.

---

## 11. Implementation Steps

### Step 1: Install Dependencies

```bash
npm install zustand axios
```

Zustand 5.x for state management. Axios 1.x for HTTP client. Both are specified in `docs/ARCHITECTURE.md` as target dependencies.

### Step 2: Create the API Client

Create `src/shared/lib/api/axios.ts` and `src/shared/lib/api/index.ts`.

Configure the Axios instance with:

- `baseURL` from `envConfig.apiUrl`
- `timeout: 10_000`
- `withCredentials: true`
- Request interceptor for `Authorization` header
- Response interceptor for 401 handling

### Step 3: Add API Endpoint Constants

Modify `src/shared/config/constants.ts` to add:

```ts
export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
  },
} as const
```

### Step 4: Create Auth Module Types

Create `src/modules/auth/types/auth.dto.ts` with DTOs for login request, login response, and user data.

Create `src/modules/auth/types/index.ts` barrel.

### Step 5: Create Auth Module Mapper

Create `src/modules/auth/mappers/auth.mapper.ts` to map DTOs to `AuthUser`.

Create `src/modules/auth/mappers/index.ts` barrel.

### Step 6: Create Auth Module Services

Create `src/modules/auth/services/auth.service.ts` with `login`, `logout`, and `getCurrentUser` functions.

Create `src/modules/auth/services/index.ts` barrel.

Create `src/modules/auth/index.ts` module barrel.

### Step 7: Create the Zustand Auth Store

Create `src/shared/stores/useAuthStore.ts` with the store definition (see §4.4).

### Step 8: Update the useAuth Hook

Modify `src/shared/hooks/useAuth.ts` to read from the Zustand store instead of returning hardcoded values.

### Step 9: Add roleLogin Utility

Modify `src/shared/utils/routes.ts` to add `roleLogin(role)`.

### Step 10: Create SessionRestorer Component

Create `src/shared/components/auth/SessionRestorer.tsx`.

### Step 11: Update App.tsx

Modify `src/App.tsx` to wrap `RouterProvider` with `SessionRestorer`.

### Step 12: Integrate Login Pages

Modify `src/pages/auth/VoterLoginPage.tsx` to handle form state and call `authService.login()`.

Modify `src/pages/auth/ManagementLoginPage.tsx` similarly.

### Step 13: Add Logout to Layouts

Modify `src/shared/components/layouts/VoterLayout.tsx` to include a logout button.

Modify `src/shared/components/layouts/ManagementLayout.tsx` to include a logout button.

### Step 14: Verify

```bash
npm run format && npm run lint && npm run build
```

---

## 12. Dependencies and Integration Points

### 12.1 Existing Frontend Infrastructure to Reuse

- `src/shared/types/auth.types.ts` — `UserRole`, `AuthUser`, `AuthStatus`, `AuthSession` (reuse as-is).
- `src/shared/config/constants.ts` — `ROUTES`, `USER_ROLES`, `ADMIN_ONLY_MANAGEMENT_PAGES` (extend with `API_ENDPOINTS`).
- `src/shared/config/env.config.ts` — `envConfig.apiUrl` (use as Axios `baseURL`).
- `src/shared/hooks/useAuth.ts` — Keep the hook signature, replace the implementation.
- `src/shared/components/auth/AuthGuard.tsx` — Fully functional, no changes needed.
- `src/shared/utils/routes.ts` — `roleHome()` (extend with `roleLogin()`).
- `src/routes/index.tsx` — Route definitions (no changes needed).

### 12.2 Required Backend Authentication Endpoints

| Endpoint        | Method | Purpose                                   | Required     |
| --------------- | ------ | ----------------------------------------- | ------------ |
| `/auth/login`   | POST   | Authenticate user, return token/user data | Yes          |
| `/auth/me`      | GET    | Validate session, return current user     | Yes          |
| `/auth/logout`  | POST   | Invalidate server-side session            | Recommended  |
| `/auth/recover` | POST   | Send password recovery email              | Out of scope |

### 12.3 Token/Cookie Requirements

- If HttpOnly cookies: Backend must set `Set-Cookie` with `HttpOnly`, `Secure`, `SameSite=Strict` (or `Lax`). CORS must allow `Access-Control-Allow-Credentials: true`.
- If JWT Bearer: Backend must return token in login response body. Frontend attaches `Authorization: Bearer <token>`.

### 12.4 Missing Backend Contracts

**All backend contracts are unknown.** The login request/response shape, the `/auth/me` response shape, and the logout behavior must be confirmed before implementing the service layer. The DTOs defined in this plan are preliminary and must be adjusted to match the actual backend API.

### 12.5 Future Authorization Integration Points

- Role-based route guards are already implemented in `AuthGuard`.
- Admin-only page restrictions are already implemented via `ADMIN_ONLY_MANAGEMENT_PAGES`.
- Fine-grained permissions (e.g., "can edit elections", "can view logs") are not yet implemented and are out of scope.

### 12.6 Assumptions That Could Not Be Validated

1. The backend has a `/auth/login` endpoint that accepts email/password and returns user data.
2. The backend has a `/auth/me` endpoint that returns the current user when a valid session exists.
3. The backend has a `/auth/logout` endpoint that invalidates the session.
4. The backend uses either HttpOnly cookies or JWT Bearer tokens (not both simultaneously in conflicting ways).
5. The backend returns a `role` field in the user data that matches the `UserRole` type.
6. CORS is configured to allow `withCredentials: true` requests from the frontend origin.

---

## 13. Validation Strategy

### 13.1 Login State Updates

- After calling `authService.login()` with valid credentials, verify that the Zustand store contains `status: 'authenticated'` and the correct `user` object.
- After calling `authService.login()` with invalid credentials, verify that the store contains `status: 'unauthenticated'` and an error is displayed.

### 13.2 Global Authentication State Availability

- Verify that `useAuth()` returns the correct state from any component in the application (voter portal, management portal, login pages).
- Verify that `useAuthStore` is accessible outside of React components (e.g., in Axios interceptors via `useAuthStore.getState()`).

### 13.3 Role Detection

- After login as a voter, verify `user.role === 'voter'`.
- After login as an admin, verify `user.role === 'admin'`.
- After login as an auditor, verify `user.role === 'auditor'`.
- Verify that `ManagementSidebar` shows the Settings link only for admins.

### 13.4 Session Restoration After Page Reload

- Log in as any user.
- Reload the page.
- Verify that the `SessionRestorer` calls `GET /auth/me` and restores the user state.
- Verify that the user is not redirected to login (if the session is valid).

### 13.5 Valid Session Restoration

- With a valid session, verify that `GET /auth/me` returns user data.
- Verify that the store transitions from `status: 'unknown'` to `status: 'authenticated'`.

### 13.6 Expired or Invalid Session Handling

- With an invalid/expired token (or no session), verify that `GET /auth/me` returns 401.
- Verify that the store transitions from `status: 'unknown'` to `status: 'unauthenticated'`.
- Verify that the user is redirected to the appropriate login page.

### 13.7 Protected Route Behavior

- Unauthenticated user accessing `/portal` → redirected to `/login`.
- Unauthenticated user accessing `/management` → redirected to `/management/login`.
- Authenticated voter accessing `/management` → redirected to `/management/login`.
- Authenticated admin accessing `/portal` → redirected to `/login`.

### 13.8 Role-Based Route Access

- Voter can access voter portal routes.
- Admin can access management routes including Settings.
- Auditor can access management routes except Settings (UI-level restriction).

### 13.9 Redirect Behavior

- After voter login → redirected to `/portal`.
- After admin/auditor login → redirected to `/management`.
- After logout from voter portal → redirected to `/login`.
- After logout from management portal → redirected to `/management/login`.

### 13.10 Logout from Both Portals

- Click logout in voter portal → verify backend call, store cleared, redirected to `/login`.
- Click logout in management portal → verify backend call, store cleared, redirected to `/management/login`.

### 13.11 Zustand Store Reset Behavior

- After logout, verify `useAuthStore.getState()` returns `{ user: null, token: null, status: 'unauthenticated' }`.
- After 401 response, verify the same reset.

### 13.12 Sensitive Data Not in Logs

- Verify that `console.log` does not output tokens.
- Verify that Zustand `devtools` is only active in development.

### 13.13 Existing Quality Checks

```bash
npm run format    # Prettier formatting
npm run lint      # ESLint checks
npm run build     # TypeScript type-check + Vite build
```

All must pass after implementation.

### 13.14 Build Validation

```bash
npm run build
```

Must complete without TypeScript errors or Vite build failures.
