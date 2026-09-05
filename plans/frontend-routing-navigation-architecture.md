# Base Routing and Navigation Architecture — Votium Web

> Branch: `feat/ts-104-definir-arquitectura-de-rutas-navegacion`
> Target: define and implement the base routing + navigation architecture for the three application access flows (Voter, Administrator, Auditor).

---

## 1. Overview

### Objective

Define and implement a base routing and navigation architecture that separates the three access areas of Votium:

1. **Voter access** (public routes: voter login, voter password recovery; plus a protected voter portal).
2. **Administrator access** (public routes: admin login, admin password recovery; shares the protected management portal).
3. **Auditor access** (public routes: **same shared management login**, admin password recovery; shares the same protected management portal as the administrator).

> **Updated requirement (authoritative):** Administrators and auditors **share the same login route** and the **same protected management routes**. Management routes must **not** be duplicated. The only difference between the two roles is the **options shown in the interface** (navigation/menu visibility), resolved from the user role at render time — not from distinct routes. Initially the auditor can access **all** management routes an admin can, with the single exception of **Settings** (`/management/settings`), which is admin-only. Because they share the same login, the two roles remain distinguishable **after** authentication, from the authenticated user's role — never from a separate login entry point.

### Current state of routing

The routing architecture does **not exist yet** in the repository. The current application is a single static `App.tsx` (a design-token showcase page) mounted directly by `main.tsx` with **no router provider**.

### Main architectural decisions required

1. Choose and install the routing library (**React Router DOM 7.x**, per `docs/ARCHITECTURE.md`).
2. Establish the physical directory structure the architecture already prescribes (`src/routes/`, `src/pages/`, `src/modules/`, `src/shared/`) even though these are currently empty/absent.
3. Define a route model that separates public, voter-protected, and management-protected groups without duplicating management routes, and uses **one shared shared login** for admin and auditor.
4. Define a role-based redirection strategy that depends on an extensible auth/role contract, clearly marks the current auth infrastructure as **not yet implemented**, and distinguishes admin vs auditor by role (not by login route).
5. Centralize all route names and paths into `ROUTES` constants in `src/shared/config/constants.ts`.
6. Register the route definitions through `createBrowserRouter` in `src/routes/index.tsx`, with lazy loading per route group.

> **Important divergence found:** `docs/ARCHITECTURE.md` describes the full target structure (`src/routes/`, `src/pages/`, `src/modules/`, `src/shared/...`, store files `useAuthStore`, `useAppStore`, etc.) as if implemented. In the **actual repository most of this does not exist yet**. The plan below therefore treats the ARCHITECTURE.md directory layout as the _target_ convention to build toward, but does not assume infrastructure that is not present. Every assumption is called out explicitly in §9.

---

## 2. Current Project Analysis

### 2.1 Current routing implementation

- **No router is present.** There is no `react-router`, `react-router-dom`, or equivalent package installed.
- `src/main.tsx` mounts `<App />` directly inside `<StrictMode>` with `createRoot` — no `RouterProvider`, no `createBrowserRouter`.
- `src/App.tsx` is a static landing page showing the design tokens (colors, typography, buttons, badges, table, etc.). It is not a routed page.
- **No `src/routes/` directory exists.** `docs/ARCHITECTURE.md` §Routing describes `src/routes/index.tsx` using `createBrowserRouter`, but this file has not been created.
- The `.gitignore` already includes a `plans` and `reviews` directory (agent working directories); these are expected artifacts and should not be committed.

### 2.2 Application structure (actual)

```
src/
├── main.tsx                 # createRoot → <App /> (no providers)
├── App.tsx                  # static design-token page
├── index.css                # design tokens (@theme) + Tailwind v4
├── config/
│   └── env.d.ts             # VITE_* env typing (ImportMetaEnv)
└── shared/
    └── config/
        └── env.config.ts    # envConfig { apiUrl, refreshIntervalMs, isDev, isProd }
```

**Does NOT exist (despite being described in `docs/ARCHITECTURE.md`):**

- `src/routes/`
- `src/pages/`
- `src/modules/`
- `src/shared/components/`, `src/shared/layouts/`, `src/shared/lib/`, `src/shared/stores/`, `src/shared/types/`, `src/shared/utils/`
- `src/shared/config/constants.ts` (referenced for `ROUTES`, `QUERY_KEYS`, `API_ENDPOINTS`)
- `setupTests.ts`

### 2.3 Authentication / session infrastructure

- **None exists.** There is no auth store, no `useAuthStore`, no token management, no login/logout code.
- `docs/ARCHITECTURE.md` _plans_ a `src/shared/stores/useAuthStore.ts` (authenticated user + JWT, persisted to localStorage) and an Axios `apiClient` with a request interceptor (adds token) and response interceptor (redirects to `/login` on 401). **These are only documented, not present.**
- **Dependency to record:** authentication/session is a _missing dependency_ the routing protection must integrate with, but must not be invented by the routing task.

### 2.4 Role handling

- **None.** No user role type, no `USER_ROLES` constant, no role checks anywhere.
- The application domain implies three actor types: **voter**, **administrator**, **auditor**. These are conceptual only; no representation exists in code.
- **Dependency to record:** a role model must be introduced as part of (or in coordination with) auth, not invented ad hoc by routing. The routing plan defines the _integration contract_ only.

### 2.5 Existing layouts

- **None.** There is no `MainLayout`, `Header`, or `Sidebar`. `docs/ARCHITECTURE.md` plans `src/shared/components/layouts/MainLayout` (Header + Sidebar + `Outlet`), but no layout component exists.
- This routing task must introduce a minimal base layout scaffold structure so routes have a mounting `Outlet`, without over-implementing the full admin chrome.

### 2.6 Navigation components

- **None.** No nav, no links, no menu. The only navigation-adjacent markup is in the static `App.tsx` header (`<a href="#">` placeholders).

### 2.7 Lazy loading patterns

- **None.** No `React.lazy`, no dynamic imports, no route-level lazy loading exists anywhere.
- **Target convention (planned):** ARCHITECTURE.md implies per-route lazy loading via `createBrowserRouter` (component definitions). This must be established from scratch.

### 2.8 Existing route constants / configuration

- **None.** `src/shared/config/constants.ts` does not exist. `ROUTES` (described in ARCHITECTURE.md §Routing) is not authored anywhere.
- The only shared config is `env.config.ts`. The `@/` alias (`@/* → src/*`) is already configured in `vite.config.ts` and `tsconfig.app.json`.

### 2.9 Dependencies installed (relevant)

From `package.json`:

- Runtime: `react`, `react-dom`, `tailwindcss`, `@fontsource/inter`, `@tailwindcss/vite`.
- **Not installed** (needed): `react-router-dom` (7.x). Also absent: `zustand`, `@tanstack/react-query`, `axios`, `sonner`, `lucide-react`, `react-hook-form`, `zod` — all documented as "planned", verified absent from `package-lock.json`.

### 2.10 Summary: exists vs to implement

| Concern                                     | Exists | To implement                                                  |
| ------------------------------------------- | ------ | ------------------------------------------------------------- |
| Router library                              | No     | Install `react-router-dom@7`                                  |
| Route registration (`src/routes/index.tsx`) | No     | Create                                                        |
| Route constants (`ROUTES`)                  | No     | Create in `src/shared/config/constants.ts`                    |
| Role constants (`USER_ROLES`)               | No     | Create in `src/shared/config/constants.ts`                    |
| Page files                                  | No     | Create placeholder pages per route                            |
| Layouts                                     | No     | Create base layout scaffold (voter / management)              |
| Auth/session                                | No     | **Document as dependency** — only define integration contract |
| Guard components/hooks                      | No     | Create `RequireAuth` / redirect helpers (contract-only)       |
| Lazy loading                                | No     | Implement per route group                                     |
| 404 page                                    | No     | Create                                                        |
| Navigation components                       | No     | Create base navigation to consume `ROUTES`                    |

---

## 3. Proposed Route Architecture

The route map is organized into four named groups under a single `createBrowserRouter` tree. Management routes are defined **once** and shared by both admin and auditor.

### 3.1 Public routes (no layout / standalone)

| Route                                        | Path                        | Page                                                      | Access |
| -------------------------------------------- | --------------------------- | --------------------------------------------------------- | ------ |
| Voter login                                  | `/login`                    | `VoterLoginPage`                                          | public |
| Voter password recovery                      | `/login/recover`            | `VoterRecoverPage`                                        | public |
| Management login (shared by admin + auditor) | `/management/login`         | `ManagementLoginPage`                                     | public |
| Management password recovery                 | `/management/login/recover` | `ManagementRecoverPage`                                   | public |
| (Root)                                       | `/`                         | redirect → `/login` (or voter landing when authenticated) | public |

> **Route-naming rationale:** voter routes sit at `/` root because the voter is the primary consumer (`/login`, later `/vote`, etc.). Admin and auditor use **one shared management login** under `/management/login` — consistent with the single shared management portal and the requirement that both roles authenticate through the same flow. The role (admin vs auditor) is determined **after** authentication from the authenticated user, not from the login URL. Voter routes (root) and management routes (`/management/...`) never collide.

### 3.2 Protected Voter Portal routes

Layout: `VoterLayout` (own `Outlet`).

| Name           | Path                    | Page                |
| -------------- | ----------------------- | ------------------- |
| voter.landing  | `/portal`               | `VoterLandingPage`  |
| voter.election | `/portal/elections/:id` | `VoterElectionPage` |
| voter.history  | `/portal/history`       | `VoterHistoryPage`  |
| voter.guide    | `/portal/guide`         | `VoterGuidePage`    |
| voter.process  | `/portal/process`       | `VoterProcessPage`  |
| voter.results  | `/portal/results`       | `VoterResultsPage`  |

> A central voter portal root (e.g. `/portal`) groups the six voter screens under one protected segment. This cleanly separates voter-owned screens from public login pages and from the management portal.

### 3.3 Protected Management Portal routes (shared by Admin + Auditor)

Layout: `ManagementLayout` (own `Outlet`). **Entirely shared — defined once.**

| Name                      | Path                             | Page                        |
| ------------------------- | -------------------------------- | --------------------------- |
| management.dashboard      | `/management`                    | `DashboardPage`             |
| management.elections      | `/management/elections`          | `ElectionsPage` (list)      |
| management.electionShow   | `/management/elections/:id`      | `ElectionShowPage` (detail) |
| management.electionCreate | `/management/elections/new`      | `ElectionCreatePage`        |
| management.electionEdit   | `/management/elections/:id/edit` | `ElectionEditPage`          |
| management.candidates     | `/management/candidates`         | `CandidatesPage`            |
| management.voters         | `/management/voters`             | `VotersPage`                |
| management.logs           | `/management/logs`               | `LogsPage`                  |
| management.settings       | `/management/settings`           | `SettingsPage`              |

> The single `/management` prefix is used by **both** administrators and auditors. Both roles share the same login (`/management/login`) and the same management routes. The only enforced difference in the base architecture is that the **Settings** page (`/management/settings`) is restricted to admins; all other routes are accessible to both roles. Interface-level differences (which nav options each role sees) are applied at render time based on `user.role` inside `ManagementLayout` — not via separate routes.

### 3.4 404 / Not Found

| Name     | Path | Page           |
| -------- | ---- | -------------- |
| notFound | `*`  | `NotFoundPage` |

`*` (splat) is the last child of the root route, so any unmatched path renders `NotFoundPage`. It is accessible whether or not the user is authenticated; its navigation options adapt to session state (see §4).

### 3.5 Route-group relationship

```
/                          → public (redirect logic)
├── /login, /login/recover                       voter login flow (public)
├── /management/login, /management/login/recover shared management login (public: admin + auditor)
│
├── /portal            (VoterLayout, protected, requires voter)   ← voter portal
│     ├── /portal (landing) /elections/:id /history /guide /process /results
│
├── /management        (ManagementLayout, protected, requires admin|auditor)  ← shared
│     └── dashboard | elections([/new] | /:id[/edit]) | candidates | voters | logs | settings
│
└── *   → NotFoundPage
```

---

## 4. Route Protection and Redirection Strategy

### 4.1 Integration contract with auth (Dependency)

Because **no auth/session infrastructure exists**, the routing layer must define a _contract_ that a future auth implementation can fulfill — it must not invent fake authentication. The contract:

- `src/shared/types/auth.types.ts` — defines:
  ```ts
  export type UserRole = 'voter' | 'admin' | 'auditor'

  export interface AuthUser {
    id: string
    role: UserRole
    // future fields added by the auth module
  }

  export interface AuthSession {
    user: AuthUser | null
    status: 'unknown' | 'authenticated' | 'unauthenticated'
  }
  ```
- `src/shared/hooks/useAuth.ts` — single access point for the current session. In this base architecture it returns a **temporary** session from a placeholder store (or a mock) and is marked as the future integration seam where `useAuthStore` (Zustand) will be wired in.
- `src/shared/components/auth/AuthGuard.tsx` — checks the session and redirects per the matrix below.

> The temporary placeholder must clearly default to **unauthenticated** so protected routes genuinely redirect and the redirection logic is verifiable. Auth itself is explicitly out of scope and documented as a dependency (§9).

### 4.2 Redirection matrix

| User state                       | Visiting                     | Result                                                               |
| -------------------------------- | ---------------------------- | -------------------------------------------------------------------- |
| Unauthenticated                  | public login/recovery route  | **allowed**                                                          |
| Unauthenticated                  | protected voter portal route | **redirect** → `ROUTES.public.voterLogin` (`/login`)                 |
| Unauthenticated                  | protected management route   | **redirect** → `ROUTES.public.managementLogin` (`/management/login`) |
| Authenticated (voter)            | any login/recovery route     | **redirect** → `ROUTES.protected.voter.landing` (`/portal`)          |
| Authenticated (voter)            | protected management route   | **redirect** → `ROUTES.protected.voter.landing` (`/portal`)          |
| Authenticated (admin or auditor) | any login/recovery route     | **redirect** → `ROUTES.management.dashboard` (`/management`)         |
| Authenticated (admin or auditor) | protected voter portal route | **redirect** → `ROUTES.management.dashboard` (`/management`)         |
| Authenticated (auditor)          | `/management/settings`       | **access denied** → `ROUTES.management.dashboard` (`/management`)    |
| Any                              | `*`                          | → `NotFoundPage` (with session-aware navigation)                     |

### 4.3 Determining the redirect destination

- The destination is computed from **(auth state × user role × target route)** inside the guard(s).
- `AuthGuard` consumes `useAuth()` (`status` + `user.role`) and the target route group to choose the destination:
  - Role `voter` → voter portal (`/portal`).
  - Role `admin` **or** `auditor` → shared management portal (`/management`). Both authenticate via the **same** `/management/login`; the role comes from the authenticated user, so the redirect destination is identical for both.
  - No role / unauthenticated → the public entry route appropriate to the portal being protected:
    - voter portal → `/login`
    - management portal → `/management/login` (one shared login for admin and auditor).
- **Role-based UI difference (not route difference):** `ManagementLayout` renders navigation/menu options from the user's role. The auditor initially sees the **same** routes the admin sees, except **Settings**; the admin-facing nav shows all including Settings. This keeps routes identical and pushes authorization to the interface + a single admin-only page guard (see §4.4).
- If the session status is `unknown` (e.g. restoring from localStorage), the guard renders a **loading state** instead of redirecting, avoiding a flash of incorrect redirect. The `unknown` status is part of the auth contract (§4.1) and gives the future auth layer a correct behavior to attach to.

### 4.4 Guard structure (avoid duplication, allow future per-page authorization)

- One generic `AuthGuard` component used at the **layout route level**:
  - `VoterLayout` wraps its children with a guard requiring `role === 'voter'`.
  - `ManagementLayout` wraps its children with a guard requiring `role === 'admin' || role === 'auditor'`.
- Because guards sit at the **layout level**, every descendant management route is protected for both roles without repeating the guard per page.
- The **only** admin-specific management route is **Settings** (`/management/settings`). It is guarded **per page** with `allowedRoles={['admin']}`, reusing the same `AuthGuard` (or a small `RoleGuard` wrapping it). Pages/components render settings links conditionally on `user.role === 'admin'`; an auditor hitting `/management/settings` directly is redirected to `ROUTES.management.dashboard`.
- The `allowedRoles` prop on `AuthGuard` is the extension point for any future per-page authorization, so this design does not need to change when finer rules appear.

### 4.5 Login/recovery routes for authenticated users

- A single `PublicOnlyGuard` (or a redirect wrapper inside the same `AuthGuard` with a `redirectAuthenticated` prop) prevents an authenticated user from seeing `/login`, `/login/recover`, or `/management/login`, and sends them to their portal.
- Since there is only **one** management login (`/management/login`), there is no need to distinguish which login an authenticated admin/auditor sees — they simply never see any login route.
- Redirection uses React Router `<Navigate replace />` to avoid polluting history.

---

## 5. Lazy Loading Strategy

### 5.1 Which areas to lazy load

Lazy load at the **route group** (portal) level using `React.lazy` + dynamic import per route entry in `src/routes/index.tsx`:

- **Voter portal group** loaded lazily (its pages/`VoterLayout`).
- **Management portal group** loaded lazily (its pages/`ManagementLayout`).
- **Public login/recovery pages** lazy loaded individually (small, but consistent pattern).
- **NotFoundPage** lazy loaded (renders rarely, only on unmatched paths).

### 5.2 Why

- The voter portal and the management portal are large, independent feature areas that a given user will **never** use together. Splitting them yields meaningful initial-load savings and matches the separate-access-flow model of the task.
- Public login pages are light; lazy loading them is a low-cost, uniform pattern that keeps every page in the route table a lazy import (single convention).

### 5.3 How it fits the existing architecture

- `docs/ARCHITECTURE.md` prescribes `createBrowserRouter` in `src/routes/index.tsx` and a `pages/` layer. Lazy loading via `React.lazy` on route components composes directly with `createBrowserRouter`.
- No architectural change is required solely for lazy loading — it reuses the prescribed routing file and page layer.
- Each lazily loaded component is wrapped with a shared `LoadingBoundary`/`lazyImport` helper (defined once in `src/routes/helpers/lazy.tsx`) that renders a design-system-compliant skeleton/spinner while the chunk loads (see `DESIGN_SYSTEM.md` §16.1). This prevents an empty flash and keeps loading presentation consistent.

### 5.4 Caution

- Lazy loading is applied to **route components only**. It is not applied to shared assets, layouts that must stay in the critical path, or unrelated modules — nothing else in the current codebase warrants splitting.

---

## 6. Centralized Route Constants Strategy

### 6.1 Location

`src/shared/config/constants.ts` — the file `docs/ARCHITECTURE.md` already designates for `ROUTES` (alongside `QUERY_KEYS` and `API_ENDPOINTS`). Create this file (it does not exist yet) starting with `ROUTES` and `USER_ROLES`.

### 6.2 Organization

Structure `ROUTES` as nested objects mirroring the route groups:

```ts
export const ROUTES = {
  public: {
    voterLogin: '/login',
    voterRecover: '/login/recover',
    managementLogin: '/management/login', // shared admin + auditor
    managementRecover: '/management/login/recover',
  },
  protected: {
    voter: {
      index: '/portal',
      election: '/portal/elections/:id',
      history: '/portal/history',
      guide: '/portal/guide',
      process: '/portal/process',
      results: '/portal/results',
    },
    management: {
      index: '/management',
      dashboard: '/management',
      elections: '/management/elections',
      electionShow: '/management/elections/:id',
      electionCreate: '/management/elections/new',
      electionEdit: '/management/elections/:id/edit',
      candidates: '/management/candidates',
      voters: '/management/voters',
      logs: '/management/logs',
      settings: '/management/settings', // admin-only: guarded per page
    },
  },
  notFound: '*',
} as const

export const USER_ROLES = {
  voter: 'voter',
  admin: 'admin',
  auditor: 'auditor',
} as const

export const AUDIT_ONLY_MANAGEMENT_PAGES = [
  ROUTES.protected.management.settings,
] as const
```

> These paths are the **source of truth**. Route definitions, `<Link>`/`<Navigate>`, guards, and any future navigation all import from `ROUTES`. Dynamic params (`:id`) are kept in the constant; consumers interpolate the id at the call site, e.g. `` `…` `` — a helper `buildRoute(path, params)` may be added only if multiple consumers need it (avoid overengineering per §planning requirements).

### 6.3 How routes and navigation consume them

- `src/routes/index.tsx` uses the `ROUTES` values as the `path` for each route record.
- Guards use `ROUTES.management.index`, `ROUTES.protected.voter.index`, etc. as `<Navigate>` destinations — never hardcoded strings.
- Future navigation components (`Header`, `Sidebar`, breadcrumbs) map from `ROUTES` to build labels + `to` props.
- Full path constants (e.g. a `PUBLIC_PATHS`/`PRIVATE_PATHS` array) are derived from `ROUTES` inside `index.tsx` when a guard needs a whitelist.

### 6.4 Avoiding hardcoded strings

- The base `LoginPage`, `NotFoundPage`, and guard components ship **no literal URL strings**; everything resolves through `ROUTES`.
- The ESLint rule set is unchanged (no new lint plugin) — consistency is enforced by convention and code review, documented here.

---

## 7. File-by-File Implementation Plan

All paths relative to the repo root. "Modified" indicates a change to an existing file; "Created" a new file.

### Dependencies

- **`package.json`** — _Modified_ — add `react-router-dom@^7`. Add `npm install` result.
- **`package-lock.json`** — _Modified_ (generated by `npm install`).

### Configuration / providers

- **`src/main.tsx`** — _Modified_ — keep `StrictMode`/`createRoot`; render `<App />` unchanged at this layer (the router provider lives in `App.tsx` per ARCHITECTURE dependency tree). Ensure no router import leaks here.
- **`src/App.tsx`** — _Modified_ — replace the static design-token page with the root composition: `<BrowserRouter><Routes …/></BrowserRouter>` **or** `<RouterProvider router={router} />` (preferred, since routes are defined via `createBrowserRouter`). The design-token page content is either moved to a `DesignTokensPage` (recommended, keep as a public dev page) or removed.

### Route table

- **`src/routes/index.tsx`** — _Created_ — exports `router` built with `createBrowserRouter`. Defines the full tree:
  - Root route with `handle` metadata for redirects and lazy `children`.
  - Public login/recovery routes (lazy).
  - Protected `VoterLayout` branch (lazy group) with `AuthGuard`-gated children.
  - Protected `ManagementLayout` branch (lazy group) with `AuthGuard`-gated children.
  - Splat `*` → `NotFoundPage` (lazy).
  - Root index redirect provisioning.
- **`src/routes/helpers/lazy.tsx`** — _Created_ — exports a `lazyImport`/`loadable` helper wrapping `React.lazy` + a shared design-system loading fallback, and a `withSuspense` wrapper. This is the single lazy-loading mechanism.

### Centralized constants

- **`src/shared/config/constants.ts`** — _Created_ — exports `ROUTES` (per §6), `USER_ROLES`, and (if needed for guards) derived path whitelists. This file is the future home of `QUERY_KEYS`/`API_ENDPOINTS` per ARCHITECTURE, but those are **not** added here (out of scope).

### Types

- **`src/shared/types/auth.types.ts`** — _Created_ — `UserRole`, `AuthUser`, `AuthSession`. Auth integration contract (see §4.1).

### Auth session access (contract seam)

- **`src/shared/hooks/useAuth.ts`** — _Created_ — returns the current session (`{ user, status }`). For this base architecture it reads from a placeholder (documented as the future `useAuthStore` seam) and defaults to `status: 'unauthenticated'` so guards behave correctly. **Explicitly marked as: replace this internals with `useAuthStore` when auth lands.**
- **`src/shared/hooks/index.ts`** — _Created_ — barrel re-exporting `useAuth`.

### Auth/route guards

- **`src/shared/components/auth/AuthGuard.tsx`** — _Created_ — generic guard: props `{ children, allowedRoles?, redirectTo?, redirectAuthenticatedTo? }`. Implements the redirection matrix (§4.2) using `useAuth`, `ROUTES`, and `<Navigate replace />`. Handles `status === 'unknown'` by rendering a loading state.
- **`src/shared/components/auth/index.ts`** — _Created_ — barrel.

### Layouts

- **`src/shared/components/layouts/VoterLayout.tsx`** — _Created_ — voter portal shell: `<AuthGuard allowedRoles={['voter']} redirectTo={managementLogin}><Outlet /></AuthGuard>` plus a minimal header/nav placeholder (labels from `ROUTES`). Own `Outlet` for nested pages.
- **`src/shared/components/layouts/ManagementLayout.tsx`** — _Created_ — management shell (shared admin+auditor): `<AuthGuard allowedRoles={['admin','auditor']} redirectTo={managementLogin}><Outlet /></AuthGuard>` plus a minimal nav placeholder that reads `useAuth()` to decide which nav items to show (e.g. Settings only if `role === 'admin'`). This is the single shared shell; no admin/auditor variants. Settings nav item rendered conditionally on role; direct URL access to `/management/settings` is also blocked by a per-page guard (see §4.4).
- **`src/shared/components/layouts/index.ts`** — _Created_ — barrel.

### Pages (placeholders, pure composition per ARCHITECTURE §Pages)

Public:

- **`src/pages/auth/VoterLoginPage.tsx`**, **`VoterRecoverPage.tsx`** — _Created_ — placeholder forms (composition only; no auth logic).
- **`src/pages/auth/ManagementLoginPage.tsx`**, **`ManagementRecoverPage.tsx`** — _Created_ — shared login page for both admin and auditor (one form, role determined post-auth).

Voter portal:

- **`src/pages/voter/VoterLandingPage.tsx`**, **`VoterElectionPage.tsx`**, **`VoterHistoryPage.tsx`**, **`VoterGuidePage.tsx`**, **`VoterProcessPage.tsx`**, **`VoterResultsPage.tsx`** — _Created_.

Management portal (shared):

- **`src/pages/management/DashboardPage.tsx`** — _Created_.
- **`src/pages/management/ElectionsPage.tsx`**, **`ElectionShowPage.tsx`**, **`ElectionCreatePage.tsx`**, **`ElectionEditPage.tsx`** — _Created_.
- **`src/pages/management/CandidatesPage.tsx`**, **`VotersPage.tsx`**, **`LogsPage.tsx`** — _Created_.
- **`src/pages/management/SettingsPage.tsx`** — _Created_ — admin-only page; wraps its content in `<AuthGuard allowedRoles={['admin']} redirectTo={management.dashboard}>`. This is the only management route that carries a per-page guard.

Error / fallback:

- **`src/pages/error/NotFoundPage.tsx`** — _Created_ — WCAG-AA compliant 404 with a primary "Back to portal" / "Go to login" action resolved from session state via `useAuth` + `ROUTES` (if no session → links to relevant login; if session → desktop/portal home). Follows `DESIGN_SYSTEM.md` (clarity, empty/error state patterns, accessible focus, keyboard nav).
- **`src/pages/error/ErrorBoundaryPage.tsx`** _(optional, recommended)_ — _Created_ — renders route errors via React Router's `ErrorBoundary`, using the design-system error state (§16.3). Skip if explicitly out of scope.

> Page files are **placeholders** (pure composition, minimal markup consistent with the design tokens). Implementing full page content / auth logic is out of scope for this routing task.

### Tests

- **`src/routes/index.test.tsx`** (or colocated `src/routes/routes.test.tsx`) — _Created_ — route accessibility, guard redirects, 404 handling, lazy loading presence. Place beside the file it tests per ARCHITECTURE §Testing.
- **`src/shared/config/constants.test.ts`** — _Created (optional)_ — asserts `ROUTES`/`USER_ROLES` shape and uniqueness of paths (guards against duplicate route strings).

> Testing is only meaningful once a runner is available; see §10 — the target test stack (Jest) is **not installed**, so these files may be authored but not executable until the test dependency is added.

---

## 8. Implementation Steps

Recommended order (each step ends runnable/verifiable):

1. **Install router dependency**
   - `npm install react-router-dom@^7`
   - Verify with `npm run build` (type-check + Vite build succeeds).

2. **Create centralized constants**
   - Create `src/shared/config/constants.ts` with `ROUTES` and `USER_ROLES` (§6).
   - Create `src/shared/types/auth.types.ts` (§4.1).
   - Create `src/shared/hooks/useAuth.ts` + barrel (placeholder, defaults unauthenticated).
   - Create `src/shared/components/auth/AuthGuard.tsx` + barrel.

3. **Create lazy-loading helper**
   - Create `src/routes/helpers/lazy.tsx`.

4. **Create layouts (guards + Outlet)**
   - Create `src/shared/components/layouts/VoterLayout.tsx` and `ManagementLayout.tsx` + barrel.

5. **Create placeholder pages**
   - Public auth pages (`src/pages/auth/`): voter login + recover and one shared management login + recover (admin and auditor share).
   - Voter portal pages (`src/pages/voter/`): 6 screens.
   - Management pages (`src/pages/management/`): 10 screens (including `SettingsPage` with admin-only guard).
   - `src/pages/error/NotFoundPage.tsx` (and optional `ErrorBoundaryPage.tsx`).

6. **Register routes**
   - Create `src/routes/index.tsx` with `createBrowserRouter`, wiring constants, lazy imports, guards, layouts, and the `*` splat.

7. **Rewire the app root**
   - Replace the static content of `src/App.tsx` with the router composition (`<RouterProvider router={router} />`). Move the design-token page to `src/pages/dev/DesignTokensPage.tsx` (optional) or remove it.

8. **Format and lint**
   - `npm run format`
   - `npm run lint`
   - `npm run build` (final verification, must pass clean).

9. **(Optional, if test stack is installed) Add route tests**
   - `src/routes/index.test.tsx` + `src/shared/config/constants.test.ts` per §7.
   - `npm test` (only if Jest is available; otherwise defer — §10).

> Step ordering note: steps 2–6 are independent in content but grouped for readability; they can be implemented in the listed order without architectural blockers, since each file only references files created before it (constants → types → hooks → guards → layouts → helpers/pages → routes → root).

---

## 9. Dependencies and Integration Points

### 9.1 Existing infrastructure relied upon

- **`@/` path alias** — already configured (`vite.config.ts`, `tsconfig.app.json`), used for all imports.
- **`docs/ARCHITECTURE.md` layout contract** — the target `src/routes`, `src/pages`, `src/shared`, and `src/shared/config/constants.ts` structure this plan builds toward.
- **Design system tokens** in `src/index.css` (@theme) — used by loading fallback, guards, layout placeholders, and the 404 page per `DESIGN_SYSTEM.md`.
- **Strict TS + ESLint + Prettier** tooling — the quality gate applied to every new file.

### 9.2 Missing infrastructure (must be provided elsewhere / by another task) — NOT implemented here

- **Authentication / session management** — `useAuthStore` (Zustand), token storage, login/logout, JWT handling, `apiClient` interceptors. The routing layer only defines the `useAuth`/`AuthSession` contract; a real implementation must replace the placeholder. **This is the primary integration point.**
- **User roles data** — actual role source (from auth token/user object). Routing defines `UserRole` + `USER_ROLES` but the real value comes from auth.
- **Axios / API layer** — not needed for routing itself, but the 401-redirect behavior it would introduce later (`/login`) must be reconciled with this plan's route paths.
- **State management (Zustand)** — `useAuth` currently defaults to unauthenticated; wiring Zustand persistence is a follow-up.
- **Testing stack (Jest, RTL)** — documented as planned but **not installed**; route tests cannot run until added. Verify executable before authoring tests.
- **Sonner / toasts, TanStack Query** — out of scope for routing; no dependency here.

### 9.3 Required future integrations

- Replace `useAuth` placeholder internals with `useAuthStore` once auth exists (single seam — no route changes needed).
- Tighten per-management-page authorization inside `ManagementLayout` when role scoping per page is required (guards already support `allowedRoles`).
- Wire the Axios 401 interceptor redirect target to `ROUTES.public.managementLogin` (currently it would point at `/login`; reconcile with the voter login vs the shared management login).
- Optionally add `lucide-react` for the layout nav / 404 icons (per `DESIGN_SYSTEM.md` icon rule) once installed.

### 9.4 Assumptions that cannot be validated from the repository

- **Actor model semantics** ("voter/admin/auditor") are inferred from the task description; no code, docs, or API contract in the repo defines them or their exact permissions. The `UserRole` union is a first definition.
- **Management portal root path `/management`** and voter root `/portal` are proposals; no existing asset constrains them. If the API/docs later define a canonical base path, the values are centralized in `ROUTES` and trivially changeable.
- **Management login path** `/management/login` is a proposal; no existing asset constrains it. It is shared by admin and auditor by design. If the API/docs later define a canonical base path, the value is centralized in `ROUTES` and trivially changeable.
- **No backend contract** exists for login/recovery endpoints, so those pages are placeholders only.

---

## 10. Validation Strategy

### 10.1 Route accessibility

- Run `npm run dev`, manually visit each public route and confirm placeholder pages render.
- Confirm the root `/` redirects appropriately (unauthenticated → `/login`).

### 10.2 Protected route behavior

- As **unauthenticated** (placeholder default), visit `/portal` → expect redirect to `/login`; visit `/management` → expect redirect to `/management/login`.
- Temporarily force `useAuth` to a mocked voter to see `/portal` render; force admin and auditor to see `/management` render (do **not** ship mock auth — use it only for local verification or a dev-only override).

### 10.3 Session-based redirects

- With a mocked authenticated session, visit `/login`, `/login/recover`, `/management/login` → each redirects to the correct portal per §4.2.

### 10.4 Role-based redirects

- Voter → any `/management` route → redirected to `/portal`.
- Admin and auditor → `/management` renders (both share the same shell; no duplicate routes).
- Admin/auditor → any `/portal` route → redirected to `/management`.

### 10.5 404 handling

- Navigate to an arbitrary unknown URL → `NotFoundPage`.
- Confirm the 404 page's primary action resolves against session state (logged-in → portal home; logged-out → relevant login).
- Confirm WCAG AA basics: visible focus, keyboard-navigable link, accessible label, sufficient contrast (`DESIGN_SYSTEM.md` §20).

### 10.6 Lazy loading behavior

- Inspect the devtools network panel / `dist/` assets: voter portal chunk and management portal chunk are emitted as **separate** lazy chunks.
- Visiting `/` loads only critical-path chunks (public + small core); visiting `/portal` or `/management` triggers a network request for the respective chunk.

### 10.7 Centralized route usage

- Grep for hardcoded literal URLs (`'/portal'`, `'/management'`, `'/login'`, etc.) outside of `src/shared/config/constants.ts` — should be **none** (all via `ROUTES`).
- `ROUTES` and `USER_ROLES` are exported without mutation (`as const`), typed as TS literal unions.

### 10.8 Existing lint / type / build gates

- `npm run lint` — ESLint must pass (flat config unchanged).
- `npm run build` — `tsc -b` strict type-check + Vite production build must pass clean.
- `npm run format && npm run format:check` — Prettier conformance.

### 10.9 Tests (conditional)

- Only if the target test stack (Jest + React Testing Library) is installed: add and run `src/routes/index.test.tsx` and `src/shared/config/constants.test.ts` covering route rendering, guard redirects (using a mocked `useAuth`), and 404 handling. Defer script wiring (`npm test`) until that dependency exists.

---

## Final Notes

- This plan intentionally **does not implement** auth, roles, layouts chrome, or page content beyond placeholders. It defines the routing skeleton, the centralized route constants, the guard/redirect contract, and the lazy-loading strategy, and clearly flags the authentication integration point as the next hard dependency.
- The single biggest risk from the repository analysis is that `docs/ARCHITECTURE.md` describes a structure newer than the actual codebase (which is still the design-token baseline). Implementers must build toward the documented structure without assuming the documented files exist.
