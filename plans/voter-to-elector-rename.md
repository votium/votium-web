# Voter → Elector Rename — Implementation Plan

## 1. Objective

Rename every reference to "voter" → **elector** in the application codebase so
identifiers, types, constants, routes, components, files, and user-facing copy
match the product terminology (`ELECTOR` is the official role — the backend
returns `role: "ELECTOR"` in `GET /api/v1/electors/me`, and all elector
endpoints use `/electors/...`).

This rename is **functionally required**, not cosmetic: `roleHome`/`roleLogin`
(`src/shared/utils/routes.ts`) and `VoterLayout`'s `AuthGuard` compare roles
against `USER_ROLES.VOTER`; once the elector `/me` returns `"ELECTOR"`, those
checks would fail and mis-route the flow to `/management`. The
`ELECTOR` role value must exist and match the backend.

Scope: **source code in `src/` and plan documents used by the current work.**
Public URL path **values** are preserved (`/login`, `/login/recover`,
`/portal/*`) unless explicitly confirmed otherwise — only the `ROUTES` object
keys change. Historical records (`docs/`, previously committed plans under
`plans/`, `review/`) are **not** rewritten; they are records. New plans use
"elector".

## 2. Current State Inventory

92 matches of `voter` (case-insensitive) across `src/`. Breakdown:

- **Role**: `UserRole = 'ADMINISTRATOR' | 'AUDITOR' | 'VOTER'` and
  `USER_ROLES.VOTER = 'VOTER'` — must become `ELECTOR` (value-critical).
- **Route constants**: `ROUTES.public.voterLogin/voterRecover`,
  `ROUTES.protected.voter.*` (keys only; URL values stay).
- **Schema export**: `voterLoginSchema` (alias of `loginSchema`).
- **Components/pages/layout**: `VoterLayout`, `VoterLoginPage`,
  `VoterRecoverPage`, seven `Voter*Page` in `pages/voter/`.
- **Consumers**: `src/routes/index.tsx` (lazy imports + route wiring),
  `RootRedirect`, `NotFoundPage`, `ComponentsShowcasePage`,
  `ManagementLoginPage` (link to elector login), `auth401.ts`,
  `src/shared/utils/routes.ts`.
- **Management registry**: `VotersPage` + `ROUTES.protected.management.voters`
  - sidebar "Voters" (the elector registry in the admin portal).
- **UI copy**: "Voter navigation", "Voter login", "Go to your voter portal",
  "Manage registered voters." (Some copy already says "elector", e.g. the
  management login's "¿Eres elector?", and "Portal electoral" — no change).

## 3. Rename Mapping

| Source token                                                                                                               | Target token                                                                           |
| -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `VOTER` (role), `USER_ROLES.VOTER`                                                                                         | `ELECTOR`, `USER_ROLES.ELECTOR` (value `'ELECTOR'`)                                    |
| `voterLogin` / `voterRecover` (ROUTES keys)                                                                                | `electorLogin` / `electorRecover` (URLs `/login`, `/login/recover` unchanged)          |
| `ROUTES.protected.voter.*`                                                                                                 | `ROUTES.protected.elector.*` (URLs `/portal/*` unchanged)                              |
| `VoterLayout`                                                                                                              | `ElectorLayout`                                                                        |
| `VoterLoginPage` / `VoterRecoverPage`                                                                                      | `ElectorLoginPage` / `ElectorRecoverPage`                                              |
| `VoterLandingPage` / `VoterElectionPage` / `VoterHistoryPage` / `VoterGuidePage` / `VoterProcessPage` / `VoterResultsPage` | `Elector*` counterparts                                                                |
| `pages/voter/` (dir)                                                                                                       | `pages/elector/`                                                                       |
| `voterNav`                                                                                                                 | `electorNav`                                                                           |
| `voterLoginSchema`                                                                                                         | `electorLoginSchema`                                                                   |
| `VotersPage` / `management.voters` / `'Voters'` (sidebar)                                                                  | `ElectorsPage` / `management.electors` / `'Electors'` (see §6)                         |
| "Voter navigation" / "Voter login" / "your voter portal" / "registered voters"                                             | "Elector navigation" / "Elector login" / "your elector portal" / "registered electors" |

## 4. File-by-File Implementation Plan

### 4.1 Foundation (must land first)

| File                             | Action | Responsibility                                                                                                                                                                                                                                                              |
| -------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/types/auth.types.ts` | modify | `UserRole` → `'ADMINISTRATOR' \| 'AUDITOR' \| 'ELECTOR'`.                                                                                                                                                                                                                   |
| `src/shared/config/constants.ts` | modify | `USER_ROLES.ELECTOR = 'ELECTOR'`; rename `ROUTES.public.voterLogin`/`voterRecover` → `electorLogin`/`electorRecover` (values unchanged); `ROUTES.protected.voter` → `elector` (values unchanged); `ROUTES.protected.management.voters` → `electors` (value decision in §6). |
| `src/shared/utils/routes.ts`     | modify | `roleHome`/`roleLogin` compare `USER_ROLES.ELECTOR` and return `ROUTES.protected.elector.index` / `ROUTES.public.electorLogin`.                                                                                                                                             |

### 4.2 Layout and pages

| File                                                                                  | Action                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/layouts/VoterLayout.tsx` → `ElectorLayout.tsx`                 | rename file; component `ElectorLayout`, `electorNav`, `USER_ROLES.ELECTOR`, `redirectTo={ROUTES.public.electorLogin}`, all `ROUTES.protected.elector.*`, `aria-label="Elector navigation"`. |
| `src/shared/components/layouts/index.ts`                                              | rename re-export.                                                                                                                                                                           |
| `src/pages/voter/` → `src/pages/elector/` + six `Voter*Page.tsx` → `Elector*Page.tsx` | rename files and component names.                                                                                                                                                           |
| `src/pages/auth/VoterLoginPage.tsx` → `ElectorLoginPage.tsx`                          | rename file + component (functional rework is the MFA login plan).                                                                                                                          |
| `src/pages/auth/VoterRecoverPage.tsx` → `ElectorRecoverPage.tsx`                      | rename file + component; `ROUTES.public.electorLogin`.                                                                                                                                      |

### 4.3 Routes and consumers

| File                                       | Action                                                                                                                                                                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/routes/index.tsx`                     | `ElectorLayout` import; lazy consts + import paths → `@/pages/auth/Elector*` and `@/pages/elector/Elector*`; route objects use `ROUTES.public.electorLogin`/`electorRecover` and `ROUTES.protected.elector.*`; `voters` path → `electors` (if §6 confirmed). |
| `src/routes/helpers/RootRedirect.tsx`      | `ROUTES.public.electorLogin`.                                                                                                                                                                                                                                |
| `src/pages/error/NotFoundPage.tsx`         | `USER_ROLES.ELECTOR`, `ROUTES.protected.elector.index`, `ROUTES.public.electorLogin`, "Go to your elector portal".                                                                                                                                           |
| `src/pages/dev/ComponentsShowcasePage.tsx` | `ROUTES.public.electorLogin`, "Elector login".                                                                                                                                                                                                               |
| `src/pages/auth/ManagementLoginPage.tsx`   | link `href: ROUTES.public.electorLogin` (description already says "¿Eres elector?").                                                                                                                                                                         |
| `src/shared/lib/api/auth401.ts`            | `USER_ROLES.ELECTOR` fallback.                                                                                                                                                                                                                               |

### 4.4 Auth module (non-functional naming)

| File                                                              | Action                                                                       |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/modules/auth/schemas/login.schema.ts`                        | `voterLoginSchema` → `electorLoginSchema`.                                   |
| `src/modules/auth/schemas/index.ts` / `src/modules/auth/index.ts` | re-export rename.                                                            |
| `src/modules/auth/services/elector.service.ts`                    | new file (see MFA login plan); no pre-existing `voter.service.ts` to rename. |

### 4.5 Management registry (see §6 decision)

`src/pages/management/VotersPage.tsx` → `ElectorsPage.tsx`; `ManagementSidebar`
label; `routes/index.tsx` lazy const + path; `ROUTES.protected.management.electors`.

## 5. What Must NOT Change

- Public URL **values**: `/login`, `/login/recover`, `/portal`, `/portal/elections/:id`,
  `/portal/history`, `/portal/guide`, `/portal/process`, `/portal/results`.
- `docs/`, `review/`, and previously committed plans under `plans/` (historical
  records). The current work plans already use "elector".
- Session-storage keys and the `AUTH_SESSION_KEY`/`MFA_SESSION_KEY` format.
- Branch names, `dist/`, commit history.
- Existing `SESSION_EXPIRED`/`SAFE_ERROR_CODES`/`ERROR_MESSAGES` values.

## 6. Open Decision — Management "Voters" registry

`VotersPage` (`/management/voters`, sidebar "Voters") is the admin-elector
registry. Renaming it to "Electors" changes the management URL
(`/management/voters` → `/management/electors`), which depends on the backend
accepting the new path, and touches the admin UI, not the elector portal.
**Default recommendation**: rename the label and component for terminology
consistency, **and** the constant/value as a single commit, **iff** the backend
route is also `/electors`; otherwise rename identifiers/labels only and keep
the `/management/voters` URL value. _Ask the user to confirm before changing
the `/management/voters` URL._

## 7. Implementation Order

1. Foundation: types + constants + `routes.ts` (role checks now use `ELECTOR`).
2. Layout + page file renames and imports (`pages`, `routes`).
3. Remaining consumers (NotFound, Showcase, RootRedirect, ManagementLogin,
   auth401).
4. Auth module schema re-export rename.
5. Management registry rename (pending §6 decision).
6. `rg -i "voter" src` → 0 matches; then the MFA login plan.

## 8. Validation

- `rg -i "voter" src` returns **no matches** (any remaining hit must be a
  justified, documented exception).
- `npm run format && npm run lint && npm run build` pass.
- Static checks: import paths for renamed pages/layout resolve; `UserRole`
  `'ELECTOR'` is the only elector role value; `ROUTES.public.electorLogin` and
  `ROUTES.protected.elector.index` used consistently.
- Manual: `/login`, `/login/recover`, `/portal` and all `/portal/*` subroutes
  render with the right layout; admin/auditor can still log in via
  `/management/login`; `NotFoundPage` elector fallback points to `/portal`;
  `roleHome`/`roleLogin` map an `ELECTOR` role to `/portal` and `/login`.
- Guards: `ElectorLayout` `AuthGuard` allows only `ELECTOR`; management layout
  excludes `ELECTOR`. A stale `VOTER`-valued stored session (from before the
  rename) is treated as unauthenticated by the guards (`clearAuth` on logout /
  `AuthGuard` redirect) — no migration needed, but verify the `SessionRestorer`
  role-aware behavior (see MFA login plan).
