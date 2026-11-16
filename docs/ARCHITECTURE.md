# Project Architecture

## Overview

Votium is an electronic voting platform. This document defines the **architecture rules and decisions** that must be followed to build the `votium-web` web application. It is the mandatory reference for any new implementation or modification of the code.

The current project is a functional foundation built on **React 19 + TypeScript (strict) + Vite 8 + Tailwind CSS v4**, on top of which modules, views, and tests will be built. All future implementations must respect the layer structure, module pattern, and conventions described here.

> **Complementary references:** visual decisions (colors, typography, tokens, components) live in `docs/DESIGN_SYSTEM.md`. This document only describes the technical architecture.

---

## Technology Stack

### Core

| Technology | Version | Purpose                                        |
| ---------- | ------- | ---------------------------------------------- |
| React      | 19.2    | Declarative UI framework (with React Compiler) |
| TypeScript | 6.0     | Strict static typing (strict mode)             |
| Vite       | 8.2     | Bundler and dev server with HMR                |
| Node.js    | 24      | Runtime                                        |

### Tooling (installed)

| Technology                  | Version | Purpose                                            |
| --------------------------- | ------- | -------------------------------------------------- |
| Tailwind CSS                | 4.3     | CSS utility framework (`@tailwindcss/vite` plugin) |
| @vitejs/plugin-react        | 6.1     | React plugin + React Compiler preset               |
| @rolldown/plugin-babel      | 0.2     | Babel with `reactCompilerPreset()`                 |
| @fontsource/inter           | 5.3     | Inter font (self-hosted)                           |
| ESLint                      | 10.9    | Linting with flat config                           |
| typescript-eslint           | 8.69    | TS rules + `@eslint/js` in ESLint                  |
| eslint-plugin-react-hooks   | 7.1     | React hooks rules                                  |
| eslint-plugin-react-refresh | 0.5     | Fast Refresh rules                                 |
| Prettier                    | 3.9     | Automatic formatting                               |
| prettier-plugin-tailwindcss | 0.8     | Sorts Tailwind classes in Prettier                 |
| @types/node                 | 24      | Node types                                         |

> **Package manager:** **npm** is used (not pnpm). The commands in this document (`npm run ...`) and the scripts in `package.json` are run with npm.

### Target stack (business libraries)

These libraries are part of the architecture decisions and will be incorporated when the business modules are implemented. **They are not installed yet** in the current baseline.

| Technology                  | Planned version | Purpose                                                |
| --------------------------- | --------------- | ------------------------------------------------------ |
| React Router DOM            | 7.x             | Declarative routing with `createBrowserRouter`         |
| Zustand                     | 5.x             | Client-side global state with `devtools` and `persist` |
| TanStack Query              | 5.x             | Server state, cache, invalidation, and synchronization |
| Axios                       | 1.x             | HTTP client with interceptors (request/response)       |
| React Hook Form             | 7.x             | Controlled forms with optimal performance              |
| Zod                         | 4.x             | Schema validation and type inference                   |
| @hookform/resolvers         | 5.x             | RHF + Zod integration (`zodResolver`)                  |
| sonner                      | 2.x             | Non-intrusive toasts                                   |
| lucide-react                | —               | Icons (the only allowed icon library)                  |
| Jest                        | 30.x            | Test runner with v8 coverage                           |
| React Testing Library       | 16.x            | User-centric component tests                           |
| @testing-library/jest-dom   | 6.x             | DOM matchers                                           |
| @testing-library/user-event | 14.x            | Simulated interactions                                 |
| ts-jest                     | 29.x            | TypeScript transformation in Jest                      |

> **Icon rule:** the only allowed icon library is **lucide-react** (per `docs/DESIGN_SYSTEM.md` §9). Icon libraries must not be mixed.

---

## Directory Structure

```
src/
├── main.tsx                          # Entry point. Mounts <App /> in StrictMode
├── App.tsx                           # Root composition (global providers when they exist)
├── index.css                         # Design system tokens + Tailwind (theme, colors, typography)
├── setupTests.ts                     # Global testing setup (@testing-library/jest-dom)
│
├── routes/
│   └── index.tsx                     # Route definitions with createBrowserRouter
│
├── pages/                            # Pure composition — no business logic
│   ├── home/
│   │   └── HomePage.tsx
│   ├── users/
│   │   ├── UsersPage.tsx             # List
│   │   ├── UserCreatePage.tsx        # Create
│   │   ├── UserShowPage.tsx          # Detail
│   │   └── UserEditPage.tsx          # Edit
│   └── todos/
│       ├── TodosPage.tsx
│       ├── TodoCreatePage.tsx
│       ├── TodoShowPage.tsx
│       └── TodoEditPage.tsx
│
├── modules/                          # Business features (autonomous)
│   ├── users/
│   │   ├── components/               # Feature UI components
│   │   ├── hooks/                    # useQuery / useMutation (TanStack Query)
│   │   ├── services/                 # HTTP calls (apiClient)
│   │   ├── mappers/                  # DTO ↔ Domain model transformation
│   │   ├── schemas/                  # Zod validations
│   │   └── types/                    # Domain types (*.types.ts) and DTOs (*.dto.ts)
│   └── todos/
│       └── (same structure)
│
└── shared/                           # Resources shared across the whole app
    ├── assets/
    │   └── react.svg
    ├── components/
    │   ├── ui/                       # Design system base components (Button, Spinner, etc.)
    │   ├── layouts/                  # MainLayout, Header, Sidebar
    │   └── error/                    # ErrorBoundary
    ├── config/
    │   ├── env.config.ts             # Environment variables (VITE_API_URL)
    │   └── constants.ts              # Routes, endpoints, query keys, pagination
    ├── hooks/                        # Reusable global hooks
    ├── lib/
    │   └── api/
    │       ├── axios.ts              # apiClient (base URL, interceptors, auth)
    │       └── queryClient.ts        # TanStack Query config (staleTime, gcTime, retry)
    ├── stores/
    │   ├── useAppStore.ts            # Theme, sidebar (persist in localStorage)
    │   └── useAuthStore.ts           # Authentication, token, user (persist in localStorage)
    ├── types/
    │   ├── api.types.ts              # ApiResponse, PaginatedResponse, ApiError
    │   ├── common.types.ts           # Status (idle | loading | success | error)
    │   └── components.types.ts       # Shared component props
    └── utils/
        └── formatters.ts             # formatDate, formatCurrency, truncateText
```

> Environment variables are centralized in `shared/config/env.config.ts` and the typing lives in `src/config/env.d.ts` (details in [Environment Variables](#environment-variables)). Additional shared constants (routes, endpoints, query keys) will live in `shared/config/constants.ts`.

---

## Layer Architecture

The application follows a **strict top-down flow** layer pattern:

```
App.tsx
  └── pages/
        └── modules/
              └── shared/
```

### Import rules

- **`pages/`** imports from `modules/` and `shared/`, never the other way around.
- **`modules/`** imports from `shared/`, never from other modules.
- **`shared/`** does not import from `modules/` or `pages/`.
- Modules are **fully autonomous**: each contains its own UI, logic, services, and internal types.

### Path aliases

The `@/` alias points to `src/` (configured in `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, and `tsconfig.node.json`):

```ts
import { Button } from '@/shared/components'
import { UserList } from '@/modules/users'
import { UsersPage } from '@/pages/users'
```

---

## Patterns per Layer

### Pages (Pure composition)

Pages are composition components that assemble modules. They do not contain business logic, state management, or HTTP calls.

```tsx
// Example: UsersPage.tsx
import { UserList } from '@/modules/users'

export function UsersPage() {
  return (
    <div>
      <UserList />
    </div>
  )
}
```

Each feature has a standard set of pages:

- `FeaturePage.tsx` — Main list
- `FeatureCreatePage.tsx` — Creation form
- `FeatureShowPage.tsx` — Detail / view
- `FeatureEditPage.tsx` — Edit form

### Modules (Business features)

Each module follows a fixed internal structure:

```
[feature]/
├── index.ts           # Barrel that re-exports everything
├── components/        # Module UI components
│   └── index.ts
├── hooks/             # TanStack Query hooks
│   └── index.ts
├── mappers/           # DTO ↔ Domain transformation
│   └── index.ts
├── schemas/           # Zod schemas (validation)
│   └── index.ts
├── services/          # HTTP calls with apiClient
│   └── index.ts
└── types/             # Domain types and DTOs
    └── index.ts
```

**Data flow within a module:**

```
Component → Hook (useQuery/useMutation) → Service → apiClient (HTTP)
                                  ↓
              Mapper (DTO → Domain) ← API response
                                  ↓
                    Component renders domain data
```

#### Types

Two type files per module:

- `*.types.ts` — Domain models (used in the app). `Date` fields are used here.
- `*.dto.ts` — API models (JSON). `string` fields are used here (dates as strings).

```ts
// user.types.ts (domain)
export interface User {
  id: string
  createdAt: Date // Date in domain
}

// user.dto.ts (API)
export interface UserDTO {
  id: string
  createdAt: string // String in DTO
}
```

#### Mappers

Transform between DTOs and domain models. DTOs are never used directly in components.

```ts
export const userMapper = {
  toDomain: (dto: UserDTO): User => ({
    ...dto,
    createdAt: new Date(dto.createdAt),
  }),
  toDomainList: (dtos: UserDTO[]): User[] => dtos.map(userMapper.toDomain),
  toCreateDTO: (user: CreateUser): CreateUserDTO => ({ ... }),
};
```

#### Services

Data access layer. Uses `apiClient` (Axios) and applies mappers when receiving a response.

```ts
export const userService = {
  getAll: async (): Promise<User[]> => {
    const { data } = await apiClient.get<UserDTO[]>(API_ENDPOINTS.USERS)
    return userMapper.toDomainList(data)
  },
  // create, update, delete...
}
```

#### Hooks

Hooks that wrap services in `useQuery` / `useMutation`. They invalidate the cache automatically with `queryClient.invalidateQueries()`.

```ts
export const useUsers = () => {
  return useQuery({
    queryKey: QUERY_KEYS.USERS,
    queryFn: userService.getAll,
  })
}

export const useCreateUser = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (user: CreateUser) => userService.create(user),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USERS }),
  })
}
```

The `queryKey` values are centralized in `@/shared/config/constants.ts`.

#### Schemas (Zod)

Form validation with Zod. TypeScript types are inferred with `z.infer`.

```ts
export const userSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.email(),
})

export type UserFormData = z.infer<typeof userSchema>
```

### Shared (Global resources)

#### UI Components

Base components are built **from scratch** within the project following the tokens and rules of `docs/DESIGN_SYSTEM.md` (§22: no external component libraries are used). They live in `src/shared/components/ui/`.

Each component defines its variants and states (default, hover, active, focus, disabled, loading) and is re-exported from `src/shared/components/ui/index.ts`. See variant and state details in `docs/DESIGN_SYSTEM.md`.

#### Theming (Dark Mode)

The design system variables and tokens live in `src/index.css` (via `@theme`). See the full specification of colors, typography, spacing, radii, shadows, and breakpoints in `docs/DESIGN_SYSTEM.md`.

Dark mode uses the class strategy (`.dark` on `<html>`), managed by the store and applied in `App.tsx`:

```tsx
useEffect(() => {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}, [theme])
```

**Never** use arbitrary raw colors when a token defined in the design system exists.

#### State Management

**Client state (Zustand):**

- `useAppStore` — Visual theme, sidebar state. Persists `theme` in localStorage.
- `useAuthStore` — Authenticated user, JWT token. Persists `user` and `token` in localStorage. Manages login/logout with localStorage cleanup.

Both stores use `devtools` (inspection in Redux DevTools) and `persist` (localStorage).

**Server state (TanStack Query):**

- `queryClient` configured with `staleTime: 5min`, `gcTime: 10min`, `retry: 1`, `refetchOnWindowFocus: false`.
- Mutations use `retry: 0`.
- Each module has its own hooks that encapsulate queries/mutations.
- Query keys are centralized in `QUERY_KEYS`.

#### API Client (Axios)

Configured in `src/shared/lib/api/axios.ts`:

- `baseURL` from `envConfig.apiUrl`
- Timeout: 10 seconds
- **Authentication:** protected requests (`apiClient`) rely on the HttpOnly session cookie sent with `withCredentials: true`. The client does not inject an `Authorization` header.
- **Public requests:** `publicApiClient` is used for public endpoints and does not send credentials.
- **Response interceptor:** on 401, clears the session and redirects to the appropriate login page.

#### Environment Variables

Defined in `.env.example` → copy to `.env`. Accessed only through `envConfig` (`@/shared/config/env.config.ts`).

```ts
envConfig.apiUrl // VITE_API_URL
envConfig.isDev // import.meta.env.DEV
envConfig.isProd // import.meta.env.PROD
```

The environment variable typing lives in `src/config/env.d.ts` (extending `ImportMetaEnv`).

---

## Forms

Standard pattern with **React Hook Form + Zod**, validating field by field (label + input + error message next to the field):

```tsx
<div className="flex flex-col gap-1.5">
  <Label htmlFor="name">Nombre</Label>
  <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
  {errors.name && (
    <span className="text-destructive text-sm">{errors.name.message}</span>
  )}
</div>
```

Error messages must explain which field it is, what happened, and how to fix it (see `docs/DESIGN_SYSTEM.md` §11.1).

---

## Routing

Configured with `createBrowserRouter` in `src/routes/index.tsx`. All pages render inside `MainLayout` (Header + Sidebar + Outlet).

```ts
/ (MainLayout)
├── / (HomePage)
├── /users (UsersPage)
│   ├── /users/create (UserCreatePage)
│   ├── /users/:id (UserShowPage)
│   └── /users/:id/edit (UserEditPage)
└── /todos (TodosPage)
    ├── /todos/create (TodoCreatePage)
    ├── /todos/:id (TodoShowPage)
    └── /todos/:id/edit (TodoEditPage)
```

Routes are exported as constants from `ROUTES` in `@/shared/config/constants.ts`.

---

## Code Quality

### Naming Conventions

| Type            | Format           | Example           |
| --------------- | ---------------- | ----------------- |
| Components      | `PascalCase.tsx` | `UserForm.tsx`    |
| Hooks           | `useX.ts`        | `useUsers.ts`     |
| Services        | `x.service.ts`   | `user.service.ts` |
| Mappers         | `x.mapper.ts`    | `user.mapper.ts`  |
| Schemas         | `x.schema.ts`    | `user.schema.ts`  |
| Domain types    | `x.types.ts`     | `user.types.ts`   |
| API types       | `x.dto.ts`       | `user.dto.ts`     |
| Stores          | `useXStore.ts`   | `useAppStore.ts`  |
| Base components | `lowercase.tsx`  | `button.tsx`      |

### Barrels (index.ts)

Each folder has an `index.ts` that re-exports its files. Barrels use explicit extensions:

```ts
export { Button } from './button.tsx'
```

### Prettier

Configuration in `prettier.config.js` (`semi: false`, `singleQuote: true`, `trailingComma: 'all'`, 2 spaces, `prettier-plugin-tailwindcss`).

Run `npm run format` after editing files. Do not format manually.

### ESLint (Flat Config)

Configuration in `eslint.config.js`. Includes:

- `@eslint/js` (recommended rules)
- `typescript-eslint` (recommended)
- `eslint-plugin-react-hooks` (flat recommended)
- `eslint-plugin-react-refresh` (Vite config)
- `globals` (`browser` config)

If additional quality rules are added, they must be defined in the ESLint flat config (not in scattered configurations).

---

## Testing

### Planned configuration

- **Runner:** Jest with `ts-jest` (`ts-jest` preset)
- **Environment:** `jsdom` (simulates browser)
- **Coverage:** v8, reports in `coverage/`
- **Mocks:** CSS and assets via `identity-obj-proxy` / `fileMock.ts`, env config mock

### Conventions

- Tests are placed next to the file they test: `UserForm.tsx` → `UserForm.test.tsx`
- React Testing Library is used for user-centric tests
- `@testing-library/jest-dom` provides DOM matchers
- `@testing-library/user-event` for simulated interactions

---

## Available Scripts

| Command                | Purpose                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run dev`          | Development server (Vite)                                         |
| `npm run build`        | Type-check (`tsc -b`) + production build (`vite build`) → `dist/` |
| `npm run preview`      | Preview the production build                                      |
| `npm run lint`         | ESLint over the whole project                                     |
| `npm run format`       | Prettier over the project                                         |
| `npm run format:check` | Check formatting without modifying                                |

> Testing and business commands are added as dependencies are installed (e.g. `npm test` with Jest).

---

## Vite Configuration

```ts
// vite.config.ts
- Plugins: @tailwindcss/vite, @vitejs/plugin-react, @rolldown/plugin-babel (with reactCompilerPreset)
- Alias: '@' → './src'
- Build output: 'dist/' (Vite default)
```

React Compiler is enabled via the Babel preset (`reactCompilerPreset()`).

---

## TypeScript Configuration

- **Target:** ES2023
- **Module:** ESNext with `moduleResolution: bundler`
- **Strict type-checking:** `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `erasableSyntaxOnly`
- **JSX:** `react-jsx`
- **Path alias:** `@/*` → `src/*`
- **`allowImportingTsExtensions`:** enabled (allows importing `.tsx` directly)
- **`verbatimModuleSyntax`:** enabled
- **`moduleDetection`:** `force`
- **`noEmit`:** true (Vite handles the bundle, tsc only type-checks)
- Project in _references_ mode (`tsconfig.json` → `tsconfig.app.json` and `tsconfig.node.json`)

---

## Module Dependency Tree

```
App.tsx
  ├── QueryClientProvider (TanStack Query)
  ├── ErrorBoundary (global error handling)
  ├── RouterProvider (React Router)
  └── Toaster (sonner)

MainLayout
  ├── Header (theme toggle, sidebar toggle, app name)
  ├── Sidebar (navigation with NavItems)
  └── <Outlet /> → Pages
```

---

## How to Add a New Feature

1. **Create the module** in `src/modules/[feature]/` with the structure: `components/`, `hooks/`, `services/`, `mappers/`, `schemas/`, `types/`.
2. **Define the types** in `types/` — domain model (`.types.ts`) and API DTO (`.dto.ts`).
3. **Create the mapper** that transforms between both.
4. **Create the service** that uses `apiClient` and the mapper.
5. **Create the hooks** with `useQuery` / `useMutation`, invalidating the corresponding query keys.
6. **Create the Zod schemas** for form validation.
7. **Create the module components** using the base components from `@/shared/components`.
8. **Create the pages** in `src/pages/[feature]/` — composition only.
9. **Register the routes** in `src/routes/index.tsx`.
10. **Add the query keys** in `QUERY_KEYS` (`@/shared/config/constants.ts`).
11. **Add the endpoints** in `API_ENDPOINTS` and the routes in `ROUTES` if applicable.
12. **Re-export** from the barrels (`index.ts`).
13. **Apply accessibility**: add the `usePage` call with the page title,
    keep a single `h1` with no skipped heading levels, ensure every
    interactive element has an accessible name and visible focus, and
    pass the 10-point checklist in `docs/DESIGN_SYSTEM.md` §20.15.
14. **Verify** with `npm run format && npm run lint && npm run build`
    (`npm run lint` includes `eslint-plugin-jsx-a11y`).

---

## Testing

The project currently has **no automated test runner** (no Jest/Vitest).
Verification of new code relies on:

- `npm run format` — Prettier formatting.
- `npm run lint` — ESLint, which includes `eslint-plugin-jsx-a11y` for
  accessibility rules.
- `npm run build` — TypeScript type-checking (`tsc`) + Vite production
  build.
- Manual checks of keyboard navigation, screen reader behavior, and the
  focus flows described in `docs/DESIGN_SYSTEM.md` §20.

If a runner is introduced later, focus flows (route focus on
navigation, modal focus trap and restore, first-invalid-field focus on
form failures) are the highest-value behaviors to cover.
