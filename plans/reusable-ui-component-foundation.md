# Reusable UI Component Foundation — Votium Web

> Branch: `feat/ts-109-componentes-base-reutilizables`
> Target: define and implement the reusable base UI component foundation that all future functional tasks will consume.

---

## 1. Overview

### Objective

Build a complete foundation of reusable, accessible, responsive UI components for Votium. These components form the shared design-system building blocks that all future functional modules (elections, candidates, voters, logs, voting flows, management panels, etc.) will use to guarantee visual and behavioral consistency across the whole application.

The foundation covers every component category the Design System references, following strictly the tokens, rules, and interaction patterns defined in `docs/DESIGN_SYSTEM.md` and the layer/architecture conventions defined in `docs/ARCHITECTURE.md`.

### Scope

The scope of this task includes:

- **Base actions and feedback:** Buttons, alerts, informational notes, toasts (via Sonner), tooltips, status badges.
- **Form controls:** Text inputs, password inputs, textareas, standard selects, searchable selects, checkboxes, radio groups, file inputs, plus any additional justified controls.
- **Overlays:** Modals, dialogs, confirmation dialogs.
- **Loading and content states:** Skeleton loaders, empty states.
- **Navigation and data controls:** Pagination.

### Role of the Design System

`docs/DESIGN_SYSTEM.md` is the sole source of truth for visual decisions: color tokens, typography, spacing scale (multiples of 4px), radii, shadows, semantic colors, interaction states, responsive rules, and accessibility requirements (WCAG AA minimum). `docs/ARCHITECTURE.md` governs where components live, how they are exported, and how they are typed.

### How this foundation supports future development

Each future functional task will consume primitives from `src/shared/components/ui/` instead of reimplementing raw controls. This guarantees:

- **Visual consistency** — every button, input, modal, badge, etc. follows the same design tokens.
- **Behavioral consistency** — keyboard, focus, error, and state behaviors are implemented once.
- **Accessibility** — WCAG AA-compliant semantics, keyboard support, and screen reader behavior baked in.
- **Responsive behavior** — components adapt across mobile, tablet, and desktop.
- **Reusability and maintainability** — one implementation per primitive, extensible via variants and props.

---

## 2. Current Project Analysis

### 2.1 Frontend framework and version

- **React 19.2** with **React Compiler** enabled (via `@rolldown/plugin-babel` + `reactCompilerPreset()` in `vite.config.ts`).
- **TypeScript 6.0** in strict mode, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `allowImportingTsExtensions` enabled in `tsconfig.app.json`.
- **Vite 8.2** with `@tailwindcss/vite` plugin and `@/` alias pointing to `src/`.

### 2.2 Styling system

- **Tailwind CSS v4** imported via `@import 'tailwindcss'` in `src/index.css`.
- The `@theme` block in `src/index.css` already defines:
  - **Color tokens:** `primary-50..950`, `accent-50..950`, `neutral-50..950`, `success-*`, `error-*`, `warning-*`, `info-*`.
  - **Spacing tokens:** 4px through 64px (multiples of 4).
  - **Radius tokens:** `radius-sm` (4px), `radius-md` (8px), `radius-lg` (12px), `radius-full`.
  - **Shadow tokens:** `shadow-sm`, `shadow-md`, `shadow-lg`.
  - **Breakpoints:** `sm` (640px) through `2xl` (1536px).
  - **Font family:** Inter (via `@fontsource/inter`).
- **Dark mode:** Not yet implemented. `docs/ARCHITECTURE.md` describes a class-based (`.dark`) strategy managed by a store in `App.tsx`, but no dark-mode theme variables exist yet. The current `index.css` defines light-only tokens.

### 2.3 Design token availability

All color scales, semantic colors, spacing, radii, shadows, breakpoints, and font tokens described in the DESIGS_SYSTEM.md are defined in `src/index.css`. **Missing Design System tokens/specifications** that will be needed by the components are documented in §11 and §15.

### 2.4 Existing shared components

The `src/shared/components/` directory contains:

| File                            | Responsibility                                                      |
| ------------------------------- | ------------------------------------------------------------------- |
| `AppLogo.tsx`                   | Brand logo (static image).                                          |
| `PageHeader.tsx`                | Shared `<header>` bar with logo and children.                       |
| `PagePlaceholder.tsx`           | Temporary title + description placeholder used by stub pages.       |
| `auth/AuthGuard.tsx`            | `AuthGuard` + `PublicOnlyGuard` route guards consuming `useAuth()`. |
| `layouts/VoterLayout.tsx`       | Voter portal layout (header + main).                                |
| `layouts/ManagementLayout.tsx`  | Management portal layout (header + sidebar + main).                 |
| `layouts/ManagementSidebar.tsx` | Management navigation sidebar.                                      |

**There is no `src/shared/components/ui/` directory yet.** No base primitives (Button, Input, etc.) exist anywhere. The `DesignTokensPage` (`src/pages/dev/DesignTokensPage.tsx`) demonstrates raw Tailwind-utility button/badge/table styling but does not expose reusable components.

### 2.5 Form handling and validation

- **No form management library is installed.** `react-hook-form`, `zod`, and `@hookform/resolvers` are listed as _planned_ target libraries in `docs/ARCHITECTURE.md` but are not in `package.json`.
- The auth pages (`ManagementLoginPage`, `VoterLoginPage`, `ManagementRecoverPage`, `VoterRecoverPage`) use raw `<input>`/`<label>`/`<button>` elements with Tailwind utilities and no validation.
- `docs/ARCHITECTURE.md` §Forms documents the intended React Hook Form + Zod pattern (label + input + error message beside the field), which should guide the form integration layer.

### 2.6 Icon library

- **`lucide-react` is NOT installed** but is defined by `docs/DESIGN_SYSTEM.md` §9.2 and `docs/ARCHITECTURE.md` (allowed icon libraries) as the only allowed icon library. It must be added as a dependency.

### 2.7 Existing dependencies (package.json)

```json
dependencies:
  @fontsource/inter, @tailwindcss/vite, react, react-dom,
  react-router-dom, tailwindcss

devDependencies:
  @babel/core, @eslint/js, @rolldown/plugin-babel, @types/babel__core,
  @types/node, @types/prettier, @types/react, @types/react-dom,
  @vitejs/plugin-react, babel-plugin-react-compiler, eslint,
  eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals,
  prettier, prettier-plugin-tailwindcss, typescript, typescript-eslint, vite
```

**Libraries that exist as "planned" in ARCHITECTURE.md but are NOT installed:** `zustand`, `@tanstack/react-query`, `axios`, `react-hook-form`, `zod`, `@hookform/resolvers`, `sonner`, `lucide-react`, and the full Jest/RTL test stack.

### 2.8 Modal, dialog, tooltip, and toast infrastructure

**None exists.** No modal/dialog/tooltip/toast code or dependencies are present anywhere in the repository.

### 2.9 Pagination patterns

**None exists.** No pagination component or pattern is present. The management tables are not implemented yet (all management pages are `PagePlaceholder` stubs).

### 2.10 Responsive patterns

- The only responsive usage is Tailwind's built-in `sm:`, `md:`, etc. utilities (e.g., `grid gap-6 sm:grid-cols-3` in `DesignTokensPage.tsx`).
- Breakpoint tokens (`sm: 640px` … `2xl: 1536px`) are defined in `src/index.css`.
- No component-specific responsive strategy exists because no reusable components exist.

### 2.11 Accessibility conventions

- **No formal accessibility infrastructure or utility** exists.
- Some existing code uses basic ARIA/Label patterns (`aria-label` on nav, `role="status"`/`aria-live="polite"` on loading states, `<label htmlFor>` in ARCHITECTURE.md form examples).
- `docs/DESIGN_SYSTEM.md` §20 mandates WCAG AA, visible focus, semantic HTML, and state communication beyond color. No `focus-visible` ring tokens or reduced-motion tokens are defined yet.

### 2.12 Testing infrastructure

- **No test runner installed.** Jest, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event`, and `ts-jest` are listed as planned in ARCHITECTURE.md but not installed.
- `src/setupTests.ts` is referenced in ARCHITECTURE.md but **does not exist** on disk.
- No test script exists in `package.json`.
- The stated convention (ARCHITECTURE.md §Testing) is Jest + `ts-jest` + jsdom, with tests placed next to the file (`button.test.tsx`), using React Testing Library.

### 2.13 Storybook or component documentation

**None exists.** No Storybook config, no component docs tooling, and no plans to add it. Component documentation will be provided via TypeScript types, JSDoc where useful, and the plan inventory in this file.

### 2.14 Existing class naming / styling conventions

- Components use PascalCase filenames (`PascalCase.tsx`) for page/layout components, **but base components are lowercase** (`button.tsx`), per ARCHITECTURE.md naming conventions.
- Barrels `index.ts` re-export components with explicit extensions: `export { Button } from './button.tsx'`.
- Tailwind utility classes are used directly; Prettier with `prettier-plugin-tailwindcss` sorts classes.

### 2.15 Summary: exists vs. needs to be created

| Item                                               | Status                     |
| -------------------------------------------------- | -------------------------- |
| React 19, Vite 8, Tailwind v4, TypeScript, routing | Present                    |
| Design tokens (`@theme` in `index.css`)            | Present                    |
| Inter font                                         | Present                    |
| Layouts (Voter, Management), auth guards           | Present                    |
| `src/shared/components/ui/` directory              | **Missing**                |
| All base UI primitives (Button, Input, etc.)       | **Missing**                |
| `lucide-react`                                     | **Not installed**          |
| `sonner`                                           | **Not installed**          |
| Modal/dialog primitive                             | **Not installed**          |
| Tooltip implementation                             | **Missing**                |
| Form library (RHF + Zod)                           | **Not installed** (target) |
| `zustand`, `@tanstack/react-query`, `axios`        | **Not installed** (target) |
| Jest + React Testing Library                       | **Not installed** (target) |
| Dark mode theme variables                          | **Missing**                |
| Focus-visible ring tokens                          | **Missing**                |
| Reduced-motion tokens                              | **Missing**                |
| Tests                                              | **Not set up**             |

---

## 3. Component Architecture Strategy

### 3.1 Location

All base UI components live under `src/shared/components/ui/`. The directory currently does not exist and must be created.

```
src/shared/components/ui/
├── index.ts                     # Barrel: re-exports every public component
├── button.tsx
├── input.tsx
├── textarea.tsx
├── select.tsx
├── searchable-select.tsx
├── checkbox.tsx
├── radio-group.tsx
├── file-input.tsx
├── alert.tsx
├── note.tsx                      # Informational note
├── badge.tsx
├── skeleton.tsx
├── empty-state.tsx
├── tooltip.tsx
├── modal.tsx
├── confirm-dialog.tsx
├── pagination.tsx
├── field.tsx                     # Shared label/helper/error wrapper
├── icons.tsx                     # Shared icon re-export / helpers (optional)
└── toaster.tsx                   # Sonner <Toaster> wrapper + helper hook
```

### 3.2 Organization

- **Base UI components** live directly in `ui/` (no further nesting) — they are the design-system primitives.
- **Layouts** (VoterLayout, ManagementLayout, ManagementSidebar, PageHeader) stay in `shared/components/layouts/` and `shared/components/` (they are composition-level, not primitives).
- **Auth guards** stay in `shared/components/auth/`.
- **AppLogo** stays in `shared/components/AppLogo.tsx`.
- **PagePlaceholder** stays in `shared/components/PagePlaceholder.tsx` and is **not** part of the reusable primitive set; it is a temporary placeholder and should eventually be replaced by the `EmptyState`/`PageHeader` primitives as pages become real.

### 3.3 Export strategy

- The barrel `src/shared/components/ui/index.ts` re-exports every public component with explicit extensions, following the existing convention:
  ```ts
  export { Button } from './button.tsx'
  ```
- All pages/modules import via `@/shared/components/ui` (or `@/shared/components/ui/index`). Individual deep imports are allowed but the barrel is the preferred entry point.
- Each component file exports one primary named export (PascalCase) plus any tightly-coupled small helpers.

### 3.4 Naming conventions

- **Files:** lowercase for base components (`button.tsx`, `searchable-select.tsx`, `confirm-dialog.tsx`) per ARCHITECTURE.md.
- **Exports:** PascalCase (`Button`, `SearchableSelect`, `ConfirmDialog`).
- **Props interfaces:** `<ComponentName>Props`, e.g., `ButtonProps`, `InputProps`.
- **Component subtype exports:** Variant-typed unions (`ButtonVariant`, `ButtonSize`, `InputVariant`).
- **Hooks:** `use<Name>` in `src/shared/hooks/` (e.g., `usePagination.ts`, `useFocusTrap.ts`).

### 3.5 Separation between base UI and domain components

- `ui/` components are **generic** — they know nothing about elections, users, candidates, etc.
- Future **domain-specific** components (e.g., `ElectionStatusBadge` mapping election states to badges) will live in `src/modules/<feature>/components/` and consume the generic primitives. No domain mapping logic lives in `ui/`.
- **Page-level** components live in `src/pages/` and only compose `ui/` + `modules/`.

### 3.6 TypeScript typing strategy

- Props interfaces exported from each `.tsx` file; the barrel re-exports them.
- Components use `forwardRef` where the underlying native element should be exposed (Button, Input, Textarea, Select, Checkbox, Radio, FileInput). React 19 `ref` as a prop is available but the conventional `forwardRef` pattern is used for compatibility with the React 19 + React Compiler setup; the implementer may use React 19's native `ref` prop if preferred. **Decision is left to the implementer, but must be consistent across all components.**
- `extends React.ComponentPropsWithoutRef<'button'>` (and analogous) is used for native element components to preserve full native typing.
- Variants are string-literal unions: `type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'icon'`.

### 3.7 Variant strategy

- Variants are represented as **typed prop unions** resolved through a small internal class-map object at the top of each file, not through dynamic string concatenation of arbitrary Tailwind classes.
- Each class map maps a variant → complete set of Tailwind token classes (using only defined design tokens).
- Props may combine multiple variant dimensions (e.g., Button `variant` + `size`).

---

## 4. Library and Dependency Strategy

### 4.1 Mandatory restrictions (from task)

| Category                  | Allowed / required dependency                                | Constraints                                                                        |
| ------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Toasts & notifications    | **Sonner** (mandatory)                                       | Visual styling aligned with Design System via Sonner's `className`/`toastOptions`. |
| Modals & dialogs          | Accessible primitive MAY be used                             | Only as behavioral/accessibility primitive; visuals and API belong to the app.     |
| Tooltips                  | Internal implementation preferred; library only if justified | Must be accessible and customizable.                                               |
| All other base components | **None allowed**                                             | Must be implemented internally.                                                    |

### 4.2 Sonner for toasts

- **Dependency to install:** `sonner` (v2.x per ARCHITECTURE.md target).
- **Usage:** Mount a single `<Toaster />` in `App.tsx` (or a dedicated `ui/toaster.tsx` wrapper wrapped with Design System `toastOptions`). Future features call the exported `toast` API (`toast.success`, `toast.error`, `toast.warning`, `toast.info`) directly from `sonner`.
- **Abstraction decision:** A minimal helper wrapper (not a proxy replacing Sonner) MAY be added at `src/shared/components/ui/toaster.tsx` exporting:
  - `<VotiumToaster />` — the `<Toaster>` bound with Design System `toastOptions`.
  - Optionally named helpers `showSuccess`, `showError`, `showWarning`, `showInfo` that wrap `sonner` calls with consistent defaults.
  - This maintains consistency without hiding Sonner's API. The plan does **not** create an internal toast implementation.
- **Tailwind v4 + Sonner:** Sonner's styling is applied via `toastOptions.classNames` or inline styles using the design tokens (e.g., `rounded-md`, `border`, `shadow-md`, semantic background colors).
- **Custom content note:** Sonner's `toast.custom` may be used for specialized notification content (e.g., action buttons) but standard `toast.success/error/warning/info` covers the base variants.

### 4.3 Modal and dialog primitive

- **Existing dependencies:** none provide dialog behavior.
- **Recommendation:** Use **native `<dialog>` element** with React, or add a minimal accessible primitive. Given the restrictions and the target stack, the recommended approach is:

  **Option A (preferred): internal implementation on native `<dialog>` + `<Dialog>` semantics.**

  Modern browsers support the native `<dialog>` element with built-in focus trapping, Esc-key handling, `showModal()` for modal behavior, and `::backdrop`. React 19 renders `<dialog>` natively. Implementing `Modal`/`ConfirmDialog` directly on `<dialog>`:
  - Requires no third-party dependency.
  - Preserves full design-system styling (the dialog content is fully controlled by the app).
  - Provides accessible dialog behavior, focus management (initial focus on the dialog, restore on close), Escape behavior (`cancel` event), and overview scroll lock natively.
  - Requires a small internal hook/utility for focus restoration and initial-focus targeting (e.g., `useDialogFocus`).

  **Option B (fallback):** Add `@radix-ui/react-dialog` or `react-aria`'s `useDialog`/`useModalOverlay` as a behavioral primitive. This is only justified if Option A proves insufficient in testing (e.g., React materialization issues with `<dialog>` + React Compiler). Radix provides accessible dialog behavior (focus trap, Esc, scroll lock, aria) and is highly customizable (unstyled), satisfying the "behavioral primitive only" requirement.

  Decision: **Plan for Option A first.** Should the `tsc`/unit-test environment (jsdom) lack native `<dialog>` support or React materialization fail, escalate to Option B with justification. The associated `useFocusTrap` hook and focus-restoration utility are internal helpers.

### 4.4 Tooltip strategy

- **Recommendation: implement internally** using a small `useTooltip`/positioning hook built on `data-*` attributes, `aria-describedby`, and CSS positioning. No third-party tooltip library.
- Given that Votium's tooltips are expected to be simple informational overlays triggered by `:hover` and `:focus-visible`, an internal implementation is low-complexity and avoids an extra dependency. The positioning hook uses `getBoundingClientRect` + viewport clamping (or a CSS-only approach with `group-hover`), and supports both pointer and keyboard/focus activation, `aria-describedby`, and touch (long-press via `pointerdown` timer or focus on tap).
- Tooltips must never be the only source of essential information.

### 4.5 Why no third-party UI components for remaining base components

Per `docs/DESIGN_SYSTEM.md` §22 ("No external component library must be used. All components must be built from scratch") and the task's mandatory restrictions, every other base component (Button, Input, Textarea, Select, SearchableSelect, Checkbox, Radio, FileInput, Badge, Alert, Note, Skeleton, EmptyState, Pagination) is implemented **internally** using:

- Native HTML elements (`<button>`, `<input>`, `<textarea>`, `<select>`, `<input type="checkbox">`, `<input type="radio">`, `<input type="file">`).
- Semantic HTML + appropriate ARIA where native doesn't cover the pattern (SearchableSelect, Tooltip, Pagination).
- The existing Tailwind design tokens in `src/index.css`.

No `@radix-ui/*`, `headlessui`, `shadcn/ui`, `antd`, `chakra`, etc., is used for these components.

---

## 5. Proposed Component Inventory

For every component: responsibility, API, states/variants, accessibility, responsive, and implementation origin.

### 5.1 Actions and Feedback

#### Button (`button.tsx`)

- **Responsibility:** The only button primitive. All actions use it.
- **Implementation:** Internal (native `<button>`).
- **API:**
  ```ts
  interface ButtonProps extends React.ComponentPropsWithoutRef<'button'> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' // Design System §10
    size?: 'sm' | 'md' | 'lg'
    isLoading?: boolean
    loadingText?: string
    icon?: ReactNode // leading icon
    iconOnly?: boolean // icon-only mode
  }
  ```
- **Variants (Design System §10):** primary (primary-500 bg), secondary (neutral surface + border), ghost (transparent/neutral), destructive (error-500). Icon Button handled with `variant="ghost"` + `iconOnly` + `aria-label`.
- **States:** default, hover, active, focus-visible (ring), disabled (`aria-disabled` + `disabled`), loading (spinner + text).
- **Sizes:** sm/md/lg with min-height ≥ 44px on touch; md is the default. Icon-only uses a square min 44px.
- **Accessibility:** keyboard (native button), visible `focus-visible` ring (ring token), disabled semantics, loading communicates via `aria-busy`/`aria-labelledby` or a visually hidden loading text, `type` defaulting to `button` in form contexts unless `type="submit"` passed.
- **Responsive:** full-width option via `w-full` class passthrough (`className`).

#### Alert (`alert.tsx`)

- **Responsibility:** persistent inline message within a context (Design System §14.1). Distinguish from toast.
- **Implementation:** Internal.
- **API:**
  ```ts
  interface AlertProps {
    variant: 'info' | 'success' | 'warning' | 'error'
    title?: string
    children: ReactNode // body
    icon?: ReactNode // default from lucide
    onDismiss?: () => void // optional dismissible
    role?: 'alert' | 'status'
  }
  ```
- **Variants:** semantic (info/success/warning/error) using `*-50` background, `*-700` foreground, matching border, and a matching Lucide icon (never color-only).
- **Accessibility:** `role="alert"` for error/critical, `role="status"` + `aria-live="polite"` for non-critical; dismissible shows a close button.
- **Responsive:** full-width, wraps text.

#### Note (`note.tsx`) — Informational note

- **Responsibility:** persistent, non-intrusive inline informational content (Design System §14.3 "inline message"). Lighter-weight than Alert.
- **Implementation:** Internal.
- **API:** `variant` (info/success/warning/error), `title?`, `children`, optional `icon`.
- **Accessibility:** `role="status"`/`aria-live="polite"`; may be a `<aside>` with accessible label.
- Differentiated from Alert by visual weight and `role` (Note is always non-critical/politerizing).

#### Toasts & notifications (`toaster.tsx`)

- **Responsibility:** temporary feedback for action results (Design System §14.2).
- **Implementation:** **Sonner** (mandatory). A thin wrapper provides `<VotiumToaster>` + consistent helper calls.
- **API:**
  ```ts
  export function VotiumToaster() // <Toaster toastOptions={...} />
  export const notify = { success, error, warning, info } // optional thin wrappers
  ```
- **Variants:** success / error / warning / info, each styled with design tokens and a matching icon (Sonner built-in or Lucide custom content), auto-dismiss (default) and manual close.
- **Accessibility:** Sonner renders `role="status"`/`aria-live` for toasts; ensure `closeButton` and `richColors`/`className` produce adequate contrast and non-color indicators.

#### Tooltip (`tooltip.tsx`)

- **Responsibility:** short supplementary explanation on hover/focus (must not be sole source of info).
- **Implementation:** Internal.
- **API:**
  ```ts
  interface TooltipProps {
    label: ReactNode
    children: ReactNode // trigger
    side?: 'top' | 'bottom' | 'left' | 'right'
    delay?: number
  }
  ```
  Optionally a lower-level Hook `useTooltip` for programmatic cases.
- **Accessibility:** `aria-describedby` linked to tooltip id; visible on hover AND `focus-visible`; dismissible on Esc; role="tooltip"; respects touch.
- **Responsive:** clamped within viewport; on touch, disclosure on tap/focus rather than hover.

#### Badge (`badge.tsx`)

- **Responsibility:** short status/label with color + text + (optional) icon — never color-only (Design System §15).
- **Implementation:** Internal (`<span>`).
- **API:**
  ```ts
  interface BadgeProps {
    variant?:
      | 'neutral'
      | 'primary'
      | 'accent'
      | 'success'
      | 'warning'
      | 'error'
      | 'info'
    size?: 'sm' | 'md'
    icon?: ReactNode
    dot?: boolean // additional non-color indicator
    children: ReactNode // text label
  }
  ```
- **Accessibility:** color + text; optional dot icon; `status` communicated via text, not just color.

### 5.2 Form Controls

#### Field wrapper (`field.tsx`)

- **Responsibility:** Shared label/helper/error wrapper used by all form controls to keep label association, error message placement, and accessible error association consistent (Design System §11 and ARCHITECTURE.md §Forms).
- **Implementation:** Internal.
- **API:**
  ```ts
  interface FieldProps {
    id: string
    label?: ReactNode
    htmlFor: string
    helper?: ReactNode
    error?: ReactNode
    required?: boolean
    children: ReactNode
  }
  ```
- Renders `<label htmlFor>`, helper text, and error with `id` derived as `${id}-error` and `aria-describedby` links, preserving the native association where possible.

#### Input (`input.tsx`)

- **Responsibility:** text-based data entry for all native text types.
- **Implementation:** Internal (native `<input>`).
- **API:**
  ```ts
  interface InputProps extends React.ComponentPropsWithoutRef<'input'> {
    type?: InputHTMLAttributes['type'] // text, email, password, number, search, tel, url, ...
    leadingIcon?: ReactNode
    trailingIcon?: ReactNode
    error?: boolean
  }
  ```
- **Native types supported:** text, email, password (with visibility toggle), number, search, tel, url, and any other native type.
- **Password visibility:** a dedicated `PasswordInput` component (or an `Input` with `type="password"` + trailing eye toggle) at `src/shared/components/ui/password-input.tsx` — internal, toggling `input.type` between `password`/`text` with an accessible toggle button (`aria-pressed`/label) and the Lucide `Eye`/`EyeOff` icons.
- **Search input:** the `Input` component with `type="search"` and a Lucide search leading icon (internal). May auto-provide clear behavior via native `search` clear event.
- **States:** default, hover, focus-visible (ring), disabled, read-only (`aria-readonly`), required (`aria-required`), error (`aria-invalid` + `aria-describedby`), helper text.
- **Accessibility:** native input, `id` + label association via `Field`, `aria-invalid` on error, `aria-describedby` for helper/error, keyboard support native.
- **Responsive:** `w-full` default; min-height ≥ 44px.

#### Textarea (`textarea.tsx`)

- **Responsibility:** multi-line text entry.
- **Implementation:** Internal (native `<textarea>`).
- **Justification:** Design System §11 lists Textarea as a required form component; foreseeable features (election descriptions, candidate bios, notes) require it.
- **API:**
  ```ts
  interface TextareaProps extends React.ComponentPropsWithoutRef<'textarea'> {
    error?: boolean
    helper?: ReactNode
    label?: ReactNode
    resize?: 'none' | 'vertical' | 'both' // default 'vertical'
  }
  ```
- **Accessibility:** native textarea + Field wrapper (`aria-invalid`, `aria-describedby`).
- **Responsive:** `w-full`, min-height for touch usability.

#### Select (`select.tsx`)

- **Responsibility:** single-choice selection.
- **Implementation:** Internal, using **native `<select>`** for single selection.
- **Justification:** Design System §11 requires Select; native `<select>` provides free keyboard navigation, mobile native picker UX, and accessible semantics at zero complexity. Custom behavior is NOT needed for single selection. Only the visual styling is customized, preserving native semantics.
- **API:**
  ```ts
  interface SelectProps extends React.ComponentPropsWithoutRef<'select'> {
    error?: boolean
    helper?: ReactNode
    label?: ReactNode
    placeholder?: string // rendered as a disabled/non-value option
  }
  ```
- **States:** default, focus-visible, disabled, error, placeholder (empty value).
- **Accessibility:** native `select`, label via Field, `aria-invalid`, `aria-describedby`.
- **Responsive:** `w-full`; native mobile picker.
- Multiple selection is **not** included (not justified by Design System or current requirements; if needed later, revisit).

#### Searchable Select (`searchable-select.tsx`)

- **Responsibility:** selection from a potentially large option list with filtering. Required explicitly by the task.
- **Implementation:** Internal only. No combobox library.
- **API (see §7 for full strategy):**
  ```ts
  interface SearchableSelectOption {
    value: string
    label: string
    disabled?: boolean
    [key: string]: unknown
  }
  interface SearchableSelectProps {
    options: SearchableSelectOption[]
    value: string | null
    onValueChange: (value: string | null) => void
    label?: string
    placeholder?: string
    emptyText?: string
    disabled?: boolean
    loading?: boolean
    error?: boolean
    helper?: ReactNode
    required?: boolean
  }
  ```
- **Accessibility:** combobox pattern per APG — `role="combobox"`, `aria-expanded`, `aria-controls`/listbox, `aria-activedescendant`, `aria-selected`, `role="option"`, full keyboard (ArrowUp/Down, Enter, Escape, Home/End), focus management, `aria-describedby`.
- **Responsive:** full-width; dropdown panel full-width within container; touch-friendly option height.

#### Checkbox (`checkbox.tsx`)

- **Responsibility:** boolean/checkbox selection.
- **Implementation:** Internal. Uses native `<input type="checkbox">` visually restyled (or `appearance-none` + styled box) while preserving native semantics.
- **API:**
  ```ts
  interface CheckboxProps extends Omit<
    React.ComponentPropsWithoutRef<'input'>,
    'type'
  > {
    label?: ReactNode
    indeterminate?: boolean
    error?: boolean
  }
  ```
- **States:** checked, unchecked, **indeterminate** (via `ref.indeterminate`), disabled, focus-visible.
- **Accessibility:** native checkbox semantics; label association (`<label>`), or `aria-labelledby`; focus ring; min interaction area via the clickable label + `min-h-[44px]` tap target.
- **Group behavior:** provided by composing `Checkbox` with fieldset/legend rather than a bespoke group component; a helper `CheckboxGroup` may be added later if required.

#### Radio Group (`radio-group.tsx`)

- **Responsibility:** mutually-exclusive single choice.
- **Implementation:** Internal. Uses native `<input type="radio">` within a `<fieldset>`/`<legend>` (or a label-group) preserving native arrow-key roving tabindex semantics.
- **API:**
  ```ts
  interface RadioOption {
    value: string
    label: ReactNode
    disabled?: boolean
  }
  interface RadioGroupProps {
    name: string
    value: string | null
    onValueChange: (value: string) => void
    options: RadioOption[]
    label?: string // becomes <legend> when using fieldset
    error?: boolean
    helper?: ReactNode
    required?: boolean
    direction?: 'row' | 'column'
  }
  ```
- **Accessibility:** native radios in a group; `role="radiogroup"`/fieldset+legend; arrow-key navigation native; focus ring; `aria-invalid`.
- **Responsive:** `direction` adaptation for narrow layouts.

#### File Input (`file-input.tsx`)

- **Responsibility:** file selection UI (not upload/backend).
- **Implementation:** Internal (native `<input type="file">`).
- **API:**
  ```ts
  interface FileInputProps extends Omit<
    React.ComponentPropsWithoutRef<'input'>,
    'type'
  > {
    label?: ReactNode
    helper?: ReactNode
    error?: boolean
    accept?: string
    multiple?: boolean
    maxSizeBytes?: number // integration point, validated client-side for UX
    onFilesChange?: (files: FileList | null) => void
  }
  ```
- **Features:** hidden native input + styled drop-zone/button, accessible label (label `for` native input or labelled trigger), selected file name(s) display, empty state, disabled, error (invalid type/size), accepted types (`accept`), multiple (`multiple`), native semantics preserved (input still receives focus, keyboard, screen-reader).
- **Accessibility:** `aria-describedby`, `aria-invalid`, keyboard activation, label association.
- **Responsive:** full-width; touch-friendly minimum.

#### Additional justified controls

- **PasswordInput** — justified (Design System §11 lists "Password input"; auth flows require it). Internal. See Input section.
- **No date/time/date-range pickers in this foundation.** Design System §11 lists "Date picker" and "Time picker" as form components, but no current page requires them and no date-picker spec exists in the Design System. Including them now would require inventing substantial custom calendar/clock logic without a defined interaction model. **Documented as a follow-up/extension point** (§15).

### 5.3 Overlays

#### Modal (`modal.tsx`)

- **Responsibility:** accessible dialog/modal overlay.
- **Implementation:** Option A: internal on native `<dialog>` (fallback: Radix primitive — see §4.3).
- **API (controlled):**
  ```ts
  interface ModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description?: string
    size?: 'sm' | 'md' | 'lg'
    children: ReactNode
    footer?: ReactNode
    closeOnEscape?: boolean
    closeOnBackdrop?: boolean
    onClose?: () => void
  }
  ```
- **Features (Design System §13):** sizes sm/md/lg, header, body, footer, close button (Lucide `X`), overlay/backdrop, Escape behavior, focus management (trap + initial focus + restoration), scroll lock, `aria-modal`, `role="dialog"`, `aria-labelledby` (title), `aria-describedby` (description).
- **Accessibility:** focus trap within modal; `aria-modal="true"`; `role="dialog"`; labelled/described; Esc closes; focus returns to trigger; backdrop click optional.
- **Responsive:** full-screen presentation on mobile when content requires (`max-h`/`inset-0` on small screens), per Design System §13.

#### Confirmation Dialog (`confirm-dialog.tsx`)

- **Responsibility:** confirm/cancel action dialog, reusing Modal. Does **not** duplicate modal behavior.
- **Implementation:** Internal, built on `Modal`.
- **API:**
  ```ts
  interface ConfirmDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description?: ReactNode
    confirmLabel?: string // default 'Confirm'
    cancelLabel?: string // default 'Cancel'
    destructive?: boolean
    isLoading?: boolean
    onConfirm: () => void | Promise<void>
    onCancel: () => void
  }
  ```
- **Features:** title, description, confirm action (destructive variant = destructive button), cancel action, loading state during async confirm (button `isLoading`, disables both buttons), Escape/backdrop → cancel, focus management via Modal.
- **Accessibility:** inherits Modal dialog semantics; button focus initial on cancel or first button; clear labels; confirm is a true `<button type="button">`.

### 5.4 Loading and Content States

#### Skeleton (`skeleton.tsx`)

- **Responsibility:** structural loading placeholders (Design System §16.1 "Skeletons for structural content").
- **Implementation:** Internal.
- **API:**
  ```ts
  interface SkeletonProps {
    className?: string
    variant?: 'text' | 'rect' | 'circle'
    width?: string | number
    height?: string | number
  }
  // Plus convenience composables:
  export function SkeletonText({ lines }: { lines?: number })
  ```
- **Accessibility:** `aria-hidden="true"` on the skeleton container with an `aria-busy`/`role="status"`/visually-hidden loading message outside; respects `prefers-reduced-motion` (disable the pulse animation).
- **Composition:** primitives for text / rect / circle; future page skeletons compose them. Do not create page-specific skeletons here.

#### Empty State (`empty-state.tsx`)

- **Responsibility:** communicates absence of data + optional action (Design System §14.4, §16.2).
- **Implementation:** Internal.
- **API:**
  ```ts
  interface EmptyStateProps {
    title: string
    description?: ReactNode
    icon?: ReactNode // lucide
    action?: ReactNode // typically a Button or Link
    className?: string
  }
  ```
- **Accessibility:** proper headings; `role="status"`/`aria-live="polite"` optional; text conveys meaning.
- **Responsive:** centered, max-width wrapping.
- **Replaces** the raw text in `PagePlaceholder` future usage; supports: no data, no search results, no records.

### 5.5 Navigation and Data Controls

#### Pagination (`pagination.tsx`)

- **Responsibility:** page number navigation for list/data views. Controlled, domain-agnostic.
- **Implementation:** Internal (see §8 for full strategy).
- **API (controlled):**
  ```ts
  interface PaginationProps {
    currentPage: number
    totalPages: number
    onPageChange: (page: number) => void
    siblingCount?: number // default 1
    boundaryCount?: number // default 1
    labels?: { prev?: string; next?: string }
    disabled?: boolean
  }
  ```
- **Features:** current page, total pages, prev/next, first/last, page numbers, ellipsis for large ranges, disabled states, active state, keyboard navigation, accessible labels, screen-reader live region (`aria-live="polite"` for "Page X of Y"), responsive (collapse to prev/next + current page on small screens).
- **No data-fetching logic** — controlled by external state.

---

## 6. Form Control Strategy

### 6.1 Native semantics first

All base form controls preserve **native HTML element semantics** wherever possible:

- Input → `<input>`
- Textarea → `<textarea>`
- Select → native `<select>` (single)
- Checkbox → native `<input type="checkbox">`
- Radio → native `<input type="radio">`
- File → native `<input type="file">`
- Searchable select → custom combobox (no native equivalent; internal implementation).
- Password → native `<input type="password">` + visibility toggle.

### 6.2 Labels, helper text, error handling

Every form control integrates with the shared `Field` wrapper that renders:

```
<label htmlFor={id}>Label {required && *}</label>
  <control id={id} aria-describedby={error ? `${id}-error` : helper ? `${id}-helper` : undefined}
           aria-invalid={!!error} aria-required={required} />
  {helper && <p id={`${id}-helper`}>{helper}</p>}
  {error && <p id={`${id}-error`} role="alert">{error}</p>}
```

- `aria-invalid` on error and `aria-describedby` connecting helper/error messages.
- `role="alert"` for error messages near the field (asynchronous) — meets Design System §11.1 (errors near field, specific, actionable).
- Label association via `htmlFor`/`id` (native).

### 6.3 Validation states

- `error` boolean/`ReactNode` prop per control (design-consistent `error-*` token styling).
- Form library integration is out of scope of the base controls; base controls expose standard `value`/`onChange`/`name` native props so they work with any form library.

### 6.4 Disabled / read-only / focus states

- Disabled: native `disabled` + token class (neutral, reduced opacity, `cursor-not-allowed`), `aria-disabled` semantics preserved.
- Read-only: native `readOnly`/`aria-readonly`.
- Focus: `focus-visible` ring using a design ring token (to be added to `index.css` — see §11) so keyboard focus is unambiguous without affecting mouse focus.

### 6.5 Form integration with existing architecture

- **React Hook Form / Zod are not installed yet.** Per `docs/ARCHITECTURE.md` §Forms they are the target. The base controls are designed to be **framework-agnostic** (compatible with native form submission AND RHF once installed).
- **Distinction:**
  - **Base UI controls** (`ui/input.tsx`, etc.) — pure, framework-agnostic, native-value props.
  - **Form integration** happens in future module code via RHF `register()` or controller wrappers in `src/modules/<feature>/components/` — NOT in `ui/`.
- When RHF is installed, optional thin wrappers (`ui/form/*`) MAY be added, but this is a follow-up, not part of the base foundation. The base controls already accept RHF-compatible props (`name`, `onBlur`, `onChange`, `ref`, `defaultValue`).

---

## 7. Searchable Select Strategy

### 7.1 Internal architecture

`SearchableSelect` is a fully internal compound component (combobox pattern per ARIA APG). Structure:

```
<div role="combobox" aria-expanded aria-controls={listboxId} aria-haspopup="listbox">
  <input role="combobox" aria-activedescendant={activeOptionId} value={search} onChange={...} />
  <div role="listbox" id={listboxId}>
    {filteredOptions.map(o => <div role="option" id={...} aria-selected={...}>{o.label}</div>)}
  </div>
</div>
```

### 7.2 Search input behavior

- A text `<input>` acts as the combobox trigger/editor.
- Typing filters options case-insensitively by `label` (configurable `filterFn`).
- Displays a selected value in the input on close; clearing the input clears selection back to placeholder.

### 7.3 Option filtering

- Default: substring, case-insensitive match on `label`.
- Loading state: `loading` prop renders skeleton options in the listbox while preserving `aria-busy`.

### 7.4 Keyboard navigation (mandatory)

| Key        | Behavior                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------- |
| ArrowDown  | Move active option down; open listbox if closed; wrap at end.                                   |
| ArrowUp    | Move active option up; open listbox if closed; wrap at start.                                   |
| Home / End | Move active to first / last option (when open).                                                 |
| Enter      | Select active option (when open + an option is active); submit disabled.                        |
| Escape     | Close listbox without selecting; if already closed, leave selection unchanged and blur/restore. |
| Tab        | Close listbox, commit current selection (or leave unchanged), move focus out normally.          |
| Type-ahead | Typing focuses the input and filters.                                                           |

- `aria-activedescendant` tracks the active option for screen readers.
- Roving `aria-selected` reflects both the selected value and the active descendant.

### 7.5 Focus management

- Opens on focus / ArrowDown / typing.
- Closes on Escape / blur (with `onBlur` guard so option clicks register before close) / selection commit.
- Focus remains in the input; no focus trap (it is not a modal) but listbox always has keyboard reachability.
- On selection, optionally move focus or keep in input; value updates via `onValueChange`.

### 7.6 Open/close behavior

- Controlled `open` prop optional; internal default toggles. Recommend a controlled `open`/`onOpenChange` for testability and edge cases.
- Close on outside click (`useClickOutside` internal hook) and Escape.
- Close on select (single) by default.
- Optional `multiple` selection is **deferred** (not justified by current requirements — see §5.2 Select multiple note).

### 7.7 ARIA / screen reader requirements

- `role="combobox"` on the input with `aria-expanded`, `aria-controls` pointing to listbox id, `aria-haspopup="listbox"`.
- `role="listbox"` + `role="option"` per option with `id` (for `aria-activedescendant`) and `aria-selected`.
- `aria-activedescendant` on input pointing to the active option id.
- `aria-labelledby`/`aria-label` on the input for the field label.
- `aria-describedby` for helper/error.
- Empty results: a non-option element with `role="status"` (or `aria-live`) announcing "No results".
- No color-only states.

### 7.8 Mobile behavior

- Full-width trigger; listbox panel full-width within container, `max-h` with internal scroll.
- Touch-friendly option height ≥ 44px.
- On-screen keyboard open when the combobox input receives focus (native input).
- Consider native fallback or position clamp; panel must not overflow viewport horizontally.

### 7.9 Large option lists

- Filtered list rendered directly (virtualization deferred — only needed for very large datasets, not present in current requirements). If list sizes grow, document `useVirtual` as a future optimization.

### 7.10 Reusable API

See §5.2 `SearchableSelectProps`. The component is generic over option shape and does not reference any domain type.

---

## 8. Pagination Strategy

### 8.1 Controlled behavior

`Pagination` is a fully **controlled** component: it receives `currentPage`, `totalPages`, and `onPageChange`, and renders navigation. It never fetches data or manages page state internally.

### 8.2 API

```ts
interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  siblingCount?: number // default 1
  boundaryCount?: number // default 1
  disabled?: boolean
  labels?: { prev?: string; next?: string; first?: string; last?: string }
}
```

### 8.3 Page number calculation and ellipsis

- A pure helper `getPaginationItems(currentPage, totalPages, siblingCount, boundaryCount): (number | 'ellipsis-left' | 'ellipsis-right')[]` (in `src/shared/utils/pagination.ts`, unit-tested).
- Computes: boundary pages, current window (siblingCount around current), and inserts ellipses when gaps exist.

### 8.4 Navigation actions

- Previous / Next buttons (chevrons).
- First / Last buttons (double chevrons) included when `totalPages` large or always via props; plan includes them without harm.
- Page-number buttons for the computed window.

### 8.5 Disabled / active states

- `disabled` disables all buttons.
- Prev/First disabled when `currentPage === 1`; Next/Last disabled when `currentPage === totalPages`.
- Active current page button has a distinct non-color indicator (aria-current="page" + primary background) — not color-only.

### 8.6 Keyboard accessibility

- Page buttons are native `<button>`s (keyboard + focus visible).
- `aria-current="page"` on the active page.
- Screen reader: `aria-label` per button ("Go to page N", "Previous page", etc.).

### 8.7 Screen reader

- A visually-hidden region announces the current range: "Page X of Y" with `aria-live="polite"` (or `role="status"`).
- `nav` wrapped with `aria-label="Pagination"`.

### 8.8 Responsive behavior

- Mobile: collapse to Prev / Current page (/ Total) / Next (preferred pattern, using `hidden sm:inline-flex` on full page-number set), preserving clear Prev/Next targets.
- Desktop: full page window + ellipsis.

---

## 9. Accessibility Strategy

### 9.1 Semantic HTML (avoid ARIA when native works)

- Use native `<button>`, `<input>`, `<textarea>`, `<select>`, `<input type="checkbox">`, `<input type="radio">`, `<input type="file">`, `<dialog>`, `<label>`, `<fieldset>`, `<legend>`, `<nav>`, `<main>`, `<header>`, `<aside>`.
- ARIA only where no native element covers the pattern (SearchableSelect combobox, Tooltip, Pagination live region, Alert roles).

### 9.2 ARIA usage

- SearchableSelect: combobox/listbox/option/activedescendant/expanded/controls/selected.
- Tooltip: `role="tooltip"` + `aria-describedby`.
- Modal/Dialog: `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-describedby`.
- Alert: `role="alert"`; Note: `role="status"`.
- Form controls: `aria-invalid`, `aria-describedby`, `aria-required`, `aria-disabled`.
- Pagination: `aria-current="page"`, `aria-label`, live region.

### 9.3 Keyboard navigation

- All interactive controls are native or implement APG keyboard patterns:
  - Buttons, Inputs, Selects, Checkbox, Radio, File: native.
  - SearchableSelect: §7.4.
  - Modal/Dialog: Esc + focus trap + tab order.
  - Pagination: native buttons.
  - Tooltip: focus trigger.

### 9.4 Focus management

- Modal: initial focus on first focusable or a designated element; trap inside; restore to trigger on close (`useFocusTrap` hook + focus-restoration).
- SearchableSelect: focused input; `aria-activedescendant`; no trap.
- Global visible focus: `focus-visible` ring token across all interactive controls.

### 9.5 Visible focus

- Add a **focus ring token** to `index.css`: e.g. `--color-ring: color-mix(...)` or ring offset utilities (`ring-2 ring-offset-2`), with WCAG AA contrast.

### 9.6 Screen reader support

- All controls labeled (native `label` association or `aria-label`/`aria-labelledby`).
- State changes announced via `aria-live`/`role="status"` where non-obvious (loading, empty state, page change).

### 9.7 Color contrast

- Use semantic `*-700` foreground on `*-50` background for alerts/badges (already demonstrated in DesignTokensPage), ensuring AA contrast.
- All text/icon/state pairs verified against WCAG AA.

### 9.8 Error communication

- `aria-invalid` + `aria-describedby` to the error message; error `role="alert"`; not color-only (icon + text).

### 9.9 Status communication (not color-only)

- Badges: text + optional icon/dot.
- Alerts/Notes: icon + title + body.
- Loading: `aria-busy` + visually-hidden status.

### 9.10 Dialog accessibility

- Native `<dialog>` (or Radix fallback) gives focus trap, Esc, scroll lock; app adds initial-focus + restoration.
- `aria-labelledby` tied to dialog title id; `aria-describedby` to description id.

### 9.11 Searchable select accessibility

- Full combobox pattern (see §7) — documented explicitly due to complexity.

### 9.12 Tooltip accessibility

- `aria-describedby`, hover + focus-visible, Esc dismiss, not sole source of info.

### 9.13 Pagination accessibility

- `aria-current="page"`, labeled native buttons, live region.

### 9.14 Reduced motion

- Add tokens/utilities for reduced motion; skeleton pulse and tooltip/overlay transitions disabled under `@media (prefers-reduced-motion: reduce)`.

### 9.15 Minimum 44px touch targets

- Buttons, icon buttons, checkboxes, radios, select triggers, searchable select, file input, pagination buttons: `min-h`/`min-w` ≥ 44px on touch.

---

## 10. Responsive Strategy

### 10.1 Alignment with Design System and existing conventions

- Design System §19 mandates breakpoints (mobile/tablet/desktop/large desktop) configured in Tailwind. `index.css` already defines `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`.
- Tailwind utilities (`sm:`, `md:`, ...) are used; no component-specific media queries that conflict with tokens.

### 10.2 Forms

- `w-full` on all controls; comfortable touch height (44px); label/input layout adapts (`sm:flex-row` where appropriate, but default single-column).

### 10.3 Select controls (native)

- `w-full`; native mobile picker adapts automatically.

### 10.4 Searchable selects

- Panel `max-h` + internal scroll; `w-full`; clamped within viewport; touch-friendly option height.

### 10.5 Modals and dialogs

- Desktop: centered, `sm/md/lg` widths.
- Mobile: full-screen (`max-h-full`, `inset-0`, `rounded-none` on small screens) when content requires, per Design System §13.

### 10.6 Tooltips

- `position: fixed` clamped to viewport; on touch disclose via tap/focus.

### 10.7 Pagination

- See §8.8: full page set on `sm+`, Prev/current/Next on mobile.

### 10.8 Touch interaction

- All interactive controls respect the 44px target (Design System §19.3).

### 10.9 General principle

- Responsive does not mean shrinking content arbitrarily; components reorganize, hide auxiliary elements, or go full-screen where needed per Design System §19.4.

---

## 11. Design System Integration

### 11.1 Token consumption

All components consume only tokens already defined in `src/index.css` `@theme`:

- **Colors:** `primary-*`, `accent-*`, `neutral-*`, `success-*`, `error-*`, `warning-*`, `info-*`.
- **Typography:** `font-sans`; use Tailwind `text-*` sizes from the token hierarchy.
- **Spacing:** `spacing-*` (multiples of 4px).
- **Radius:** `radius-sm/md/lg/full`.
- **Shadows:** `shadow-sm/md/lg` (used sparingly per §8 of Design System).
- **Breakpoints:** `sm/md/lg/xl/2xl`.

### 11.2 Semantic token preference

- Components use semantic references (`bg-primary-500`, `text-error-700-area`) rather than raw arbitrary values. Where a direct semantic token would be clearer, the plan documents it; the current `@theme` already provides the raw scales, so semantic usage is achieved by consistent token selection (e.g., `primary-500` for primary actions, `error-50/700` for error alerts).

### 11.3 Interaction states

- Each component defines default, hover, active, focus-visible, disabled, loading states using the defined tokens.

### 11.4 Missing Design System definitions required for implementation

The following are **not yet defined** in `docs/DESIGN_SYSTEM.md` or `src/index.css`. They must be added (as tokens in `index.css` or small extensions), documented here rather than invented arbitrarily in components:

1. **Focus ring token** — a `--color-ring` (e.g., based on `primary-500` with adequate AA contrast on all surfaces) + `ring`/`ring-offset` utility usage. Necessary for §9.5 visible focus.
2. **Dark-mode tokens** — Design System §21.3 and ARCHITECTURE.md describe class-based dark mode, but no dark-mode `@theme` overrides exist. Components should be written to be dark-mode ready (avoid hardcoded light backgrounds), but actual dark tokens are a separate follow-up. **Assumption:** dark mode is out of scope for the base components; components use tokens so dark mode can be layered later.
3. **Reduced-motion tokens** — a `--motion-reduce`-style utility or `@media (prefers-reduced-motion: reduce)` rule for skeleton pulse and transitions.
4. **Focus-visible ring on disabled** — disabled elements must not show a focus ring (native `:disabled` + `focus-visible` handling).
5. **Button spinner** — a reusable `Spinner` component (small internal `spinner.tsx`) is needed for Button loading states. This is a trivial internal SVG spinner, not a third-party component.

These are explicitly flagged because the task forbids inventing arbitrary values without justification. Adding them to `src/index.css` as documented tokens is the correct remediation.

---

## 12. File-by-File Implementation Plan

> All paths relative to repository root. "Base UI" files live under `src/shared/components/ui/`. Base-naming is lowercase per ARCHITECTURE.md.

### 12.1 Dependency installation (package.json — modified)

| File           | Status       | Responsibility                                       |
| -------------- | ------------ | ---------------------------------------------------- |
| `package.json` | **Modified** | Add `sonner` (v2.x), `lucide-react` as dependencies. |

### 12.2 Design token extensions (`src/index.css` — modified)

| File            | Status       | Responsibility                                                                                                                        |
| --------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.css` | **Modified** | Add focus-ring token, reduced-motion utilities, and any missing base tokens documented in §11.4. No arbitrary component-level values. |

### 12.3 Base UI primitives (`src/shared/components/ui/`)

| File                                | Status      | Responsibility                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/index.ts` | **Created** | Barrel re-exporting all public components (`Button`, `Input`, `PasswordInput`, `Textarea`, `Select`, `SearchableSelect`, `Checkbox`, `RadioGroup`, `FileInput`, `Alert`, `Note`, `Badge`, `Skeleton`, `EmptyState`, `Tooltip`, `Modal`, `ConfirmDialog`, `Pagination`, `Field`, `VotiumToaster`, `Spinner`) and their props types. |
| `ui/spinner.tsx`                    | **Created** | Small internal animated spinner used by Button loading states (and optionally size/loading elsewhere). Respects reduced motion.                                                                                                                                                                                                    |
| `ui/field.tsx`                      | **Created** | Shared `Field` wrapper: label + control area + helper + error, with accessible associations (§6.2).                                                                                                                                                                                                                                |
| `ui/button.tsx`                     | **Created** | `Button` component (§5.1): variants, sizes, loading, icon, icon-only. Uses `Spinner`.                                                                                                                                                                                                                                              |
| `ui/input.tsx`                      | **Created** | `Input` component (§5.2): all native text types, `leadingIcon`/`trailingIcon`, error, integrates `Field`.                                                                                                                                                                                                                          |
| `ui/password-input.tsx`             | **Created** | `PasswordInput`: `Input` with `type="password"` + visible toggle (Lucide Eye/EyeOff), `aria-pressed` toggle button.                                                                                                                                                                                                                |
| `ui/textarea.tsx`                   | **Created** | `Textarea` (§5.2): multi-line, resize option, `Field` integration.                                                                                                                                                                                                                                                                 |
| `ui/select.tsx`                     | **Created** | `Select`: native `<select>` with restyled options/chevron, placeholder option, `Field` integration.                                                                                                                                                                                                                                |
| `ui/searchable-select.tsx`          | **Created** | `SearchableSelect` (§7): full internal combobox with filtering, keyboard, ARIA.                                                                                                                                                                                                                                                    |
| `ui/checkbox.tsx`                   | **Created** | `Checkbox` (§5.2): native checkbox with indeterminate + label + `Field`.                                                                                                                                                                                                                                                           |
| `ui/radio-group.tsx`                | **Created** | `RadioGroup` (§5.2): fieldset/legend + native radios + arrow-key nav.                                                                                                                                                                                                                                                              |
| `ui/file-input.tsx`                 | **Created** | `FileInput` (§5.2): native file input + styled trigger + file list + error.                                                                                                                                                                                                                                                        |
| `ui/alert.tsx`                      | **Created** | `Alert` (§5.1): semantic variants, icon, dismissible, `role`.                                                                                                                                                                                                                                                                      |
| `ui/note.tsx`                       | **Created** | `Note` (§5.1): informational inline note.                                                                                                                                                                                                                                                                                          |
| `ui/badge.tsx`                      | **Created** | `Badge` (§5.1): semantic variants, size, icon/dot.                                                                                                                                                                                                                                                                                 |
| `ui/skeleton.tsx`                   | **Created** | `Skeleton` + `SkeletonText` (§5.4): text/rect/circle placeholder primitives, reduced-motion aware.                                                                                                                                                                                                                                 |
| `ui/empty-state.tsx`                | **Created** | `EmptyState` (§5.4): title, description, icon, optional action.                                                                                                                                                                                                                                                                    |
| `ui/tooltip.tsx`                    | **Created** | `Tooltip` + `useTooltip` hook (§5.1, §17): hover/focus/touch, positioning, `aria-describedby`.                                                                                                                                                                                                                                     |
| `ui/modal.tsx`                      | **Created** | `Modal` (§5.3): native `<dialog>`-based (or Radix fallback), focus trap, sizes, scroll lock.                                                                                                                                                                                                                                       |
| `ui/confirm-dialog.tsx`             | **Created** | `ConfirmDialog` (§5.3): builds on `Modal`, confirm/cancel/destructive/loading.                                                                                                                                                                                                                                                     |
| `ui/pagination.tsx`                 | **Created** | `Pagination` (§8): controlled, ellipsis, responsive collapse.                                                                                                                                                                                                                                                                      |

### 12.4 Supporting hooks/utilities

| File                                   | Status      | Responsibility                                                                                                                         |
| -------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/hooks/useFocusTrap.ts`     | **Created** | Internal focus-trap hook used by `Modal` (and available for future uses).                                                              |
| `src/shared/hooks/useClickOutside.ts`  | **Created** | Outside-click detection for dropdown panels (SearchableSelect) and dismissible overlays.                                               |
| `src/shared/hooks/useReducedMotion.ts` | **Created** | Reads `prefers-reduced-motion` (used by Skeleton/tooltip/transitions).                                                                 |
| `src/shared/utils/pagination.ts`       | **Created** | `getPaginationItems()` pure helper (§8.3) + `isEllipsis` etc. Unit-testable.                                                           |
| `src/shared/utils/cn.ts`               | **Created** | Tiny `cn(...)` class-name combiner (filtering falsy, merging Tailwind classes) — small internal utility, not a third-party dependency. |

### 12.5 Toaster mounting

| File                                   | Status       | Responsibility                                                                                                         |
| -------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/toaster.tsx` | **Created**  | `VotiumToaster` (Sonner `<Toaster>` with Design System `toastOptions`) + optional `notify` helpers that wrap `sonner`. |
| `src/App.tsx`                          | **Modified** | Mount `<VotiumToaster />` (alongside `RouterProvider`).                                                                |

### 12.6 Barrel and type integration

| File                                                     | Status         | Responsibility                                                                                                                                                                                    |
| -------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/index.ts`                         | **Created**    | Optional top-level barrel re-exporting `ui/` for `@/shared/components` consumers (kept consistent with existing single-folder barrel pattern; can be omitted if `ui/index.ts` is the only entry). |
| Existing page files (e.g., auth pages, management pages) | **Unmodified** | Left as-is. Actual page migration to the new primitives is out of scope (that is future functional work). The foundation is additive.                                                             |

---

## 13. Component Implementation Order

Order respects dependency between components (a component must exist before higher-level ones).

1. **Foundation & utilities**
   - `src/index.css` token extensions (focus ring, reduced motion).
   - `src/shared/utils/cn.ts`.
   - `src/shared/hooks/useReducedMotion.ts`, `useClickOutside.ts`, `useFocusTrap.ts`.

2. **Core atomic primitives (no deps)**
   - `ui/spinner.tsx`
   - `ui/field.tsx`
   - `ui/button.tsx` (depends on spinner, cn)
   - `ui/badge.tsx`
   - `ui/alert.tsx`, `ui/note.tsx`
   - `ui/skeleton.tsx`
   - `ui/empty-state.tsx`

3. **Form controls (depend on field, cn)**
   - `ui/input.tsx`
   - `ui/password-input.tsx` (depends on input, lucide)
   - `ui/textarea.tsx`
   - `ui/select.tsx`
   - `ui/checkbox.tsx`
   - `ui/radio-group.tsx`
   - `ui/file-input.tsx`

4. **Complex form control**
   - `ui/searchable-select.tsx` (depends on field, cn, useClickOutside, useReducedMotion)

5. **Overlays**
   - `ui/modal.tsx` (depends on focus trap, cn)
   - `ui/confirm-dialog.tsx` (depends on modal, button)

6. **Feedback overlays**
   - `ui/toaster.tsx` (Sonner) + mount in `App.tsx`
   - `ui/tooltip.tsx`

7. **Data controls**
   - `src/shared/utils/pagination.ts`
   - `ui/pagination.tsx`

8. **Barrels**
   - `ui/index.ts`; optional `shared/components/index.ts`.

Rationale: foundational utilities first, then primitives, then composites (SearchableSelect, Modal, ConfirmDialog, Pagination), then the toaster and barrel. Confirmation depends on Modal; Modal depends on focus trap; forms depend on Field; buttons depend on Spinner/cn.

---

## 14. Testing Strategy

> Tests are not set up yet (see §2.12). The plan defines the target testing strategy to follow the ARCHITECTURE.md conventions (Jest + `ts-jest` + RTL + `@testing-library/jest-dom`/`user-event`, tests colocated `*.test.tsx`). Implementing the test _infrastructure_ is a prerequisite.

### 14.1 Infrastructure

- Add `jest`, `ts-jest`, `@types/jest`, `react-testing-library`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@testing-library/react`, `identity-obj-proxy`, and a `fileMock.ts`.
- Add `jest.config` (or extend `package.json`), `src/setupTests.ts` (`@testing-library/jest-dom`).
- Add `test` script: `"test": "jest"`.
- Mock CSS/assets and env config per ARCHITECTURE.md §Testing.

### 14.2 Component behavior tests

- **Button:** renders variants/sizes; loading disables + shows spinner; icon-only sets `aria-label`; disabled prevents click; click bubbles `onClick`.
- **Input/PasswordInput/Textarea:** value handling, onChange, error → `aria-invalid` + `aria-describedby`, disabled, read-only, password toggle toggles `type`.
- **Select (native):** options render, placeholder default selected, onChange, error wiring, disabled.
- **Checkbox:** checked/unchecked/indeterminate (`ref.indeterminate`), label click toggles, disabled.
- **RadioGroup:** group name, value/onChange, arrow-key navigation, disabled option.
- **FileInput:** file selection updates display; error on invalid type/size; native input receives events.

### 14.3 Accessibility tests

- Testing Library + `jest-dom`:
  - `getByRole('button')`, `getByLabelText`, `getByRole('combobox')`, etc.
  - Assert `aria-invalid`, `aria-describedby`, `aria-expanded`, `aria-activedescendant`, `aria-selected`, `aria-current="page"`.
  - Assert visible focus via class/`focus-visible` simulation where possible.
  - Formal `axe` integration optional (add `jest-axe` if desired).

### 14.4 Keyboard navigation tests

- `user-event.keyboard`:
  - **SearchableSelect:** ArrowDown/Up navigate active option (assert `aria-activedescendant`), Enter selects, Escape closes, Tab closes, Home/End.
  - **Modal:** Tab traps within, Escape calls `onOpenChange(false)`.
  - **Pagination:** buttons navigate, `aria-current` moves.
  - **RadioGroup:** arrow keys change selection.

### 14.5 Focus management tests

- Modal: initial focus lands inside; focus restored to trigger on close.
- Tooltip: focus trigger → tooltip visible; `aria-describedby` set.

### 14.6 Responsive validation

- jsdom cannot measure layout; responsive behavior is validated via build + manual/visual (no automated viewport tests planned). Document that responsive correctness is enforced by design (Tailwind breakpoints) and manually verified.

### 14.7 Interaction state tests

- hover/active via RTL where possible; `focus-visible` classes asserted via class list.

### 14.8 Searchable select behavior

- Filtering updates listbox options; empty results announces status; loading renders skeleton options + `aria-busy`; selection commits via `onValueChange`.

### 14.9 Modal / dialog behavior

- open → dialog visible + `aria-modal`; close button, Escape, backdrop click.

### 14.10 Tooltip behavior

- hover and `focus-visible` show; Esc hides; `aria-describedby`.

### 14.11 Pagination behavior

- `getPaginationItems` unit tests for boundaries/ellipses; component renders prev/next/number buttons; `aria-current`; disabled states; mobile collapse class.

### 14.12 Toast behavior with Sonner

- Mock `sonner`; assert `VotiumToaster` renders; helper calls invoke `toast.success/error/warning/info` with design options.

### 14.13 Linting, type checking, build

- `npm run lint` (ESLint flat config; React hooks/refresh).
- `npm run build` (`tsc -b` strict type-check + `vite build`).
- Ensure no unused locals/params, `verbatimModuleSyntax` (type-only imports), `erasableSyntaxOnly` respected.

---

## 15. Dependencies and Integration Points

### 15.1 Existing infrastructure to reuse

- **Design tokens / `@theme`** in `src/index.css` — reused by all components.
- **Tailwind v4 + `@tailwindcss/vite`** — styling mechanism.
- **Task-specific barrels** (`src/shared/components/{layouts,auth}/index.ts`) — pattern reused for `ui/`.
- **`@/` alias** — used by all new imports.
- **Routing + layouts + auth guards** — untouched and reused.

### 15.2 Sonner integration requirements

- Install `sonner` (v2.x).
- Create `ui/toaster.tsx` exporting `VotiumToaster` with `toastOptions` bound to design tokens.
- Mount in `App.tsx`.
- Future features import `toast`/`notify` from `ui/toaster.tsx`.

### 15.3 Modal/dialog dependency requirements

- **Primary plan:** internal `Modal` using native `<dialog>` + `useFocusTrap` hook. No new dependency.
- **Fallback:** if native `<dialog>` fails (jsdom/testing, React materialization), add `@radix-ui/react-dialog` or `react-aria` primitive and document the decision. Only the behavioral/accessibility primitive is used; visuals remain app-controlled.

### 15.4 Tooltip dependency requirements

- **None.** Internal `Tooltip` + `useTooltip`. No additional dependency.

### 15.5 Missing Design System specifications

- **Focus ring token** (`--color-ring`) — must be added.
- **Reduced-motion utility** — must be added.
- **Dark-mode theme tokens** — referenced by ARCHITECTURE.md but not present; out of scope but flagged (components must be token-driven to remain dark-mode compatible).
- **Date/time picker spec** — Design System §11 lists "Date picker"/"Time picker" but no interaction spec; deferred (§5.2).

### 15.6 Form integration points

- When `react-hook-form` + `zod` + `@hookform/resolvers` are installed (ARCHITECTURE.md §Forms), base controls integrate directly via `register()`/native props. Domain form wrappers belong in `modules/`, not `ui/`.

### 15.7 Future feature integration

- Election/voter/candidate/log modules will compose these primitives. The generic `ui/` components require **no domain knowledge**. Domain-state→component mapping (e.g., election status → Badge variant) will happen in `src/modules/<feature>/components/`.

### 15.8 Assumptions that cannot be fully validated now

1. **Dark mode** is out of scope; tokens are dark-ready but dark theme not implemented.
2. **React Hook Form / Zod** are not installed; base controls are form-agnostic by design, and form-specific wrappers are deferred until RHF is installed.
3. **Jest/RTL infra** must be set up before tests can run; the plan assumes the infra is added as part of implementation.
4. **Virtualization** for large searchable-select lists is deferred (not required by current datasets).
5. **Native `<dialog>`** is assumed sufficient; fallback to a Radix/react-aria primitive documented if it fails.
6. **`react-router-dom` version** installed is 7.18.x (the latest 7.x) whereas ARCHITECTURE.md lists 7.x — compatible.
7. The `PagePlaceholder` remains as-is; migration of existing stub pages to the new primitives is future functional work, not part of the foundation.

---

## 16. Final Summary

This plan delivers the complete reusable UI component foundation for Votium:

- **Location:** `src/shared/components/ui/` (new), supported by `src/shared/hooks/`, `src/shared/utils/`, `src/index.css` token extensions, and Sonner mounted in `App.tsx`.
- **All base components built internally** in strict compliance with `docs/DESIGN_SYSTEM.md` and mandatory library restrictions.
- **Sonner** used for toasts (thin wrapper, no replacement).
- **Modals/dialogs** implemented internally on native `<dialog>` (fallback to an accessible primitive if needed).
- **Tooltips** implemented internally.
- **Pagination** internal and controlled.
- **Accessibility:** WCAG AA target, native semantics-first, ARIA fallback for combobox/tooltip/dialog/live regions, visible focus, 44px touch targets, reduced motion.
- **Responsive:** Tailwind-token-driven across mobile/tablet/desktop.
- **Missing specs documented** (focus-ring, reduced-motion, dark-mode, date-picker) rather than invented.
