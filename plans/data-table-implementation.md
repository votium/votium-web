# DataTable — Reusable Data Table Component

> Branch: `feat/ts-105-componente-tabla-de-datos`
> Scope: build a generic, accessible, responsive `DataTable` for the management lists (Candidates, Electors, Elections, Logs). Design/visual rules are the sole source in `docs/DESIGN_SYSTEM.md`; placement/typing/export rules in `docs/ARCHITECTURE.md`.

---

## 1. Overview and current state

There is **no table or data-list component** in the repo today. The four
target views (`src/pages/management/CandidatesPage.tsx`,
`ElectorsPage.tsx`, `ElectionsPage.tsx`, `LogsPage.tsx`) are
`PagePlaceholder` stubs and no domain modules exist yet
(`src/modules/` contains only `auth`). This task is therefore **greenfield
foundation work**; there are no existing tables to refactor.

Infrastructure already present that the component will consume:

| Piece                          | Location                                                                                      | Notes                                                                                                                                                                 |
| ------------------------------ | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Pagination` (controlled)      | `src/shared/components/ui/pagination.tsx`                                                     | Takes `currentPage`/`totalPages`/`onPageChange`; already has `aria-current`, labels, `role="status"` "Page X of Y". **No page-size selector, no first/last buttons.** |
| `getPaginationItems` helper    | `src/shared/utils/pagination.ts`                                                              | Pure ellipsis calc.                                                                                                                                                   |
| `Checkbox`                     | `src/shared/components/ui/checkbox.tsx`                                                       | Native checkbox, `indeterminate`, label; label wrapper forces `min-h-[44px]` and always renders a `<label>`.                                                          |
| `Button`                       | `src/shared/components/ui/button.tsx`                                                         | Variants/sizes/loading/icon/iconOnly.                                                                                                                                 |
| `Select`, `Input`              | `src/shared/components/ui/{select,input}.tsx`                                                 | Both integrate the `Field` label/error wrapper (accessible labels out of the box).                                                                                    |
| `SearchableSelect`             | `src/shared/components/ui/searchable-select.tsx`                                              | Combobox filter control (use only if a filter needs it).                                                                                                              |
| `Skeleton`, `SkeletonText`     | `src/shared/components/ui/skeleton.tsx`                                                       | `aria-hidden` placeholders, reduced-motion aware.                                                                                                                     |
| `EmptyState`                   | `src/shared/components/ui/empty-state.tsx`                                                    | Title/description/icon/action; **`role="status"` hard-coded**.                                                                                                        |
| `Alert`                        | `src/shared/components/ui/alert.tsx`                                                          | Semantic variants; error uses `role="alert"`.                                                                                                                         |
| `Spinner`                      | `src/shared/components/ui/spinner.tsx`                                                        | Has an accessible `label` mode (`role="status"` + `sr-only`).                                                                                                         |
| `ApiPaginatedResponse<T>` type | `src/shared/types/api.types.ts`                                                               | `{ items: T[]; total: number; page: number; pageSize: number }` — the only pagination contract modeled in the repo.                                                   |
| `tabular-nums`                 | Tailwind utility; used in `DesignTokensPage`                                                  | Required for numeric table columns (DS §5.2).                                                                                                                         |
| Focus ring tokens              | `src/index.css` (`--color-ring`, `--color-ring-offset`, `ring-*` utilities used across `ui/`) | Reuse exactly as `Button`/`Select` do.                                                                                                                                |
| Icons                          | `lucide-react` (installed)                                                                    | `ArrowUp`, `ArrowDown`, `ArrowUpDown`, `ChevronsUpDown`, `X`, `Inbox`, `RefreshCw` all available.                                                                     |

Key gaps / decisions the component must cover:

- No page-size selector primitive exists → render one with `Select`.
- `Checkbox`'s forced 44px tap target makes dense table header/row cells
  too tall. DS §20.12 explicitly allows dense inline controls (≥24px) for
  table actions — the `Checkbox` needs a small additive `size`/`compact`
  option (see §7).
- No backend contract exists for candidates/electors/elections/logs lists
  (only auth endpoints are defined in `src/shared/config/constants.ts`).
  `DataTable` must therefore be **fully controlled and contract-agnostic**;
  the view maps domain models to props and back.
- TanStack Query is listed as a target in `ARCHITECTURE.md` but **is not
  installed** (auth uses `services` + `useAsyncAction`). DataTable does not
  depend on it either way (see Decisions Pending).

---

## 2. Responsibilities split (separation of concerns)

**`DataTable` owns (visual/interaction only):**

- Rendering columns, header, rows, selection column.
- Toolbar layout for declarative filters + free-form `toolbarActions`.
- Pagination footer: results summary, optional page-size selector, and
  delegation to the existing `Pagination` component.
- Loading (skeleton rows), empty, and error presentation.
- All `aria-live`/focus/keyboard behavior listed in §5.

**The view / data layer owns (never the `DataTable`):**

- Data fetching (service + hook) and caching.
- Mapping `ApiPaginatedResponse.items` → `rows`, `total` → `total`.
- Holding `page`, `pageSize`, filter values, and `selectedKeys`
  state; translating them into backend query params.
- Resetting `page` to 1 when filters/page-size change.
- Post-fetch actions (row action buttons, bulk operations triggered from
  `onSelectionChange`).
- Domain rendering inside cells (e.g. `ElectionStatusBadge`), via the
  `cell` renderer.

Rule: `DataTable` never imports `lib/api`, services, stores, or domain
types. It is generic over `TData`.

---

## 3. File plan (files affected)

| File                                       | Status       | Responsibility                                                                                                                 |
| ------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/components/ui/data-table.tsx`  | **Created**  | `DataTable` + internal `TableSkeletonRows`. Exports component + column/filter/selection/labels/props types.                    |
| `src/shared/components/ui/index.ts`        | **Modified** | Re-export `DataTable` and its types (no extension, matching the current barrel).                                               |
| `src/shared/components/ui/checkbox.tsx`    | **Modified** | Add additive `size?: 'md' \| 'sm'` (compact box for dense table cells, DS §20.12). Default `md` preserves current behavior.    |
| `eslint.config.js`                         | **Modified** | Allow `role="region"` in `jsx-a11y/no-noninteractive-tabindex` so the focusable scroll region (`tabIndex={0}`) passes lint.    |
| `src/pages/dev/ComponentsShowcasePage.tsx` | **Modified** | Add a `DataTable` demo section (states, selection, empty/error/loading) for manual verification. Dev-only, no domain coupling. |

No changes to `Pagination`, `EmptyState`, or `index.css` are required
(see §7). Pagination's `labels` shape has a pre-existing quirk (see §8) —
fix only if touched; not a blocker.

Suggested file structure for `data-table.tsx` (single file; split into
sibling files only if it exceeds ~500 lines):

```
data-table.tsx
├── types (DataTableColumn<T>, DataTableFilter, DataTableSelection?,
│          DataTableEmpty, DataTableLabels, DataTableProps<T>)
├── TableSkeletonRows       — Skeleton rows mirroring column count
└── DataTable               — main component
```

---

## 4. Component API

### 4.1 Column definition

```ts
export interface DataTableColumn<TData> {
  /** Unique id; also the default value source for cells (`String(row[id])`). */
  id: string
  /** Rendered in <th>. Plain text or any ReactNode. */
  header: React.ReactNode
  /** Cell renderer. Defaults to `String(row[id])` when omitted. */
  cell?: (row: TData) => React.ReactNode
  /** Text alignment. Defaults to 'start'. */
  align?: 'start' | 'center' | 'end'
  /** Applies `text-right tabular-nums` for numeric data (DS §5.2). */
  numeric?: boolean
  /** Optional width utility (e.g. 'w-40'). Enables `table-fixed` layouts. */
  width?: string
  className?: string
}
```

> **Deferred (user decision):** sorting (`sortable`/`sortKey`) and
> responsive column hiding (`hideBelow`) are NOT part of v1. They were
> removed from the API and will be added when a concrete view needs them.

### 4.2 Sorting model

**Deferred (user decision: "sin nada de ordenamiento de momento").** No
sort state, no `aria-sort`, no sort UI in v1. When a follow-up adds it:
server-side only, single-column, toggle `asc → desc`, `DataTable`
renders the toggle UI and the view translates `sort` → backend query
params.

### 4.3 Filters model

```ts
export interface DataTableFilter {
  id: string
  label: React.ReactNode
  type: 'search' | 'select'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Required for type='select'. */
  options?: { value: string; label: React.ReactNode }[]
}
```

- Rendered in the toolbar using `Input` (search) and `Select` (select).
  Both already provide accessible labels via `Field` (ids derived from
  `id` + a component `useId` prefix).
- **Filter state is owned by the view** and is a string per filter; the
  view translates it to backend params. The view resets `page` to 1 on
  change.
- Toolbar layout: `flex flex-wrap items-end gap-3`; search inputs
  `w-full sm:w-64`, selects fixed width. A `toolbarActions?: ReactNode`
  slot renders right-aligned free-form actions.

### 4.4 Pagination model

- Controlled: `page`, `pageSize`, `total`, `onPageChange`,
  optional `onPageSizeChange` + `pageSizeOptions` (default `[10, 25, 50, 100]`).
- `DataTable` computes `totalPages = Math.max(1, Math.ceil(total / pageSize))`
  and delegates the navigation UI to the existing `Pagination`.
- Optional compact page-size selector (`Filas por página`) rendered inline
  in the footer next to the results summary — a native `<select>` labelled
  via `<label htmlFor>`, styled like `Select` but shorter (`h-9`) so the
  line never breaks awkwardly.
- Results summary (live): `Mostrando X–Y de Z {itemLabel}`; while loading
  `Cargando {itemLabel}…`, when empty the summary footer is replaced by
  `EmptyState` (which owns the announcement). Pagination hidden when
  `total === 0`.

### 4.5 Selection model

```ts
export interface DataTableSelection {
  selectedKeys: (string | number)[]
  onSelectionChange: (keys: (string | number)[]) => void
}
```

- Requires a `rowKey: (row: TData) => string | number` prop.
- Renders a checkbox column as the **first column**.
- Header checkbox: checked when all rows on the current page are selected,
  `indeterminate` when some are, `aria-label="Seleccionar todas las filas"`. Select-all
  acts on **the current page** only (cross-page selection is a Decision
  Pending — requires backend keys).
- Row checkbox: `aria-label={`Seleccionar fila ${rowKey(row)}`}`;
  `disabled` when `isRowSelectable?.(row)` returns false.
- Selected rows get `bg-primary-50` plus the checked checkbox — never
  color-only (DS §20.5)

### 4.6 Load / empty / error props

```ts
error?: string | null        // non-null → error state
onRetry?: () => void
isLoading?: boolean          // true → skeleton rows + announce loading
empty?: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }
itemLabel?: string           // noun for announcements/summary, e.g. "candidates"
```

Precedence when rendering: `error` → `Alert`(+Retry) · `isLoading` →
table skeleton · `rows.length === 0 && total === 0` → `EmptyState` ·
otherwise the table. Toolbar remains rendered in all states (needed to
clear filters); pagination only when `total > 0`.

### 4.7 Accessibility labels

```ts
labels?: {
  tableLabel?: string       // aria-label of the scroll region; default `Tabla de ${itemLabel}`
  loading?: string          // default `Cargando ${itemLabel}…`
  pageSize?: string         // selector label; default 'Filas por página'
  }
```

### 4.8 Full props assembly

```ts
export interface DataTableProps<TData> {
  columns: DataTableColumn<TData>[]
  rows: TData[]
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  rowKey: (row: TData) => string | number
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
  itemLabel?: string
  filters?: DataTableFilter[]
  toolbarActions?: React.ReactNode
  isRowSelectable?: (row: TData) => boolean
  selection?: DataTableSelection
  empty?: {
    title: string
    description?: React.ReactNode
    action?: React.ReactNode
    icon?: React.ReactNode
  }
  labels?: DataTableLabels
  className?: string
}
```

---

## 5. Accessibility plan (WCAG 2.2 AA, DS §20)

Built into the component, enforced in one place:

- **Semantics:** real `<table>`, `<thead>`/`<tbody>`, `scope="col"` on every
  `<th>`. A hidden `<caption>` (`sr-only`) names the table.
- **Sorting: deferred to a follow-up (user decision).** No sort controls,
  no `aria-sort`, no sort props in v1. When implemented it must use a
  native `<button>` inside `<th>`, `aria-sort` on the `th`, a button
  `aria-label` stating current/next action, and an icon + `sr-only` text —
  not color/icon only (DS §20.5).
- **Selection:** native checkboxes; header checkbox labelled
  "Seleccionar todas las filas"; row checkboxes labelled per row
  ("Seleccionar fila X"); indeterminate reflects partial selection
  (existing `Checkbox` handles `indeterminate`).
- **Focus:** every interactive element (`sort` buttons, checkboxes, filter
  controls, pagination buttons, row action buttons) uses the existing
  `ring-primary-500` focus-visible pattern already used across `ui/`
  (DS §20.3). No `outline-none` without replacement.
- **Live regions (single source, no repetition):**
  - One `role="status"` **results summary** rendered while loading/with
    results: `Cargando {itemLabel}…` while loading, then
    `Mostrando X–Y de Z {itemLabel}`. Updates only when the text actually
    changes, so a page/filter/result change is announced **once** (polite).
  - Page navigation announcements come from the existing `Pagination`
    `role="status"` ("Page X of Y") — do **not** add a second page
    announcement.
  - Empty state: the summary footer is not rendered; `EmptyState`
    (`role="status"`) is the single announcement.
  - Error state: `Alert variant="error"` (title `Error al cargar {itemLabel}`,
    `role="alert"`) + `Button` "Reintentar" announces the failure and offers
    recovery (DS §14.5).
  - When `isLoading`, the table container is marked `aria-busy="true"`.
  - No `aria-live` on the individual filter inputs (avoid over-announcing,
    DS §20.9); the summary count is the only result announcement.
- **Loading / empty / error behavior:**
  - Loading: keep the `<thead>` visible (columns provide context), render
    `TableSkeletonRows` (skeleton cells `aria-hidden`, `Skeleton` already
    does this); disable pagination and selection while loading.
  - Empty: replace the table body area with `EmptyState`; keep toolbar.
  - Error: replace the table with `Alert` + Retry (`Reintentar`) button.
- **Keyboard:** no ARIA grid/roving-tabindex — rows contain real controls
  that tab in natural order (no virtualization for these list sizes).
  Keyboard users can operate selection, filters, and pagination
  fully. The horizontal-scroll region is focusable (see §6) so arrow keys
  scroll it.

---

## 6. Responsive strategy

**Decision: controlled horizontal scroll as the default**, per DS §12.1
("controlled horizontal scroll" is an explicitly allowed pattern) and
§18 (admin portal has high information density). Rationale:

- A generic card transform would require a per-column label mapping for
  every view and reproduces the `<table>` semantics as a custom interactive
  structure for screen readers — high complexity in a shared `ui/`
  component that must serve four different list shapes. DS §12.1 permits
  cards as a **per-table** choice, which can be added later per view
  without changing the shared component.
- Horizontal scroll keeps native table semantics for screen readers and a
  stable layout across every configuration, at low complexity.

Implementation:

- Scroll wrapper: `<div className="overflow-x-auto" tabIndex={0}
role="region" aria-label={labels.tableLabel}>` so keyboard users can
  scroll horizontally with arrow keys. A focus ring (`ring-primary-500`)
  is drawn on the region. `eslint.config.js` allows `role="region"` under
  `jsx-a11y/no-noninteractive-tabindex` (default only allows `tabpanel`).
- Visual affordance: a right-edge gradient overlay (absolutely positioned
  `bg-gradient-to-l from-white to-transparent`, `pointer-events-none`,
  rendered only while `canScrollRight`) sits above the scroll region—no
  `index.css` utility needed, and the scrollbar stays visible. Plus a
  `sr-only` hint ("Scroll horizontally for more columns") inside the
  region. Overflow is detected on mount/scroll/resize via
  `scrollLeft + clientWidth < scrollWidth - 1`.
- Columns keep `whitespace-nowrap` with comfortable `py-3`/`px-4` cells so
  rows never compress illegibly (DS §12.1 last rule).
- Extension point (not default): `hideBelow` per column to hide secondary
  columns on small screens; add only when a concrete view requests it.
- Footer and toolbar reflow with `flex-wrap` / `sm:` breakpoints; page-size
  selector + summary stack above pagination on mobile.

---

## 7. Reuse and small additive changes

Reused as-is: `Pagination`, `Button`, `Select`, `Input`, `Skeleton`
(`SkeletonText`), `EmptyState`, `Alert`, `Spinner`, `cn`,
`getPaginationItems`, lucide icons, `tabular-nums`, focus ring tokens.

Small additive, backward-compatible changes (justified by DS):

| File               | Change                                                                                                           | Justification                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui/checkbox.tsx`  | `size?: 'md' \| 'sm'`; `sm` keeps a 20px box but a 24×24 hit area (label `min-w-6 min-h-6 justify-center py-0`). | DS §20.12 allows dense table controls ≥24px; avoids 44px rows.                                                                                                 |
| `eslint.config.js` | Add `region` to `jsx-a11y/no-noninteractive-tabindex` `roles`.                                                   | The focusable scroll region (`tabIndex={0}` + `role="region"`) for arrow-key scrolling is a known, allowed pattern; recommended config only allows `tabpanel`. |

`ui/empty-state.tsx` and `src/index.css` are **not** modified: in the empty
state the footer/summary is not rendered, so `EmptyState` (`role="status"`)
is the single announcement and needs no override.

Not replacing anything: `Pagination` already satisfies navigation and its
own a11y. `PagePlaceholder` stays untouched (temporary stub, replaced when
real views are built).

---

## 8. Notes / inconsistencies found in the repo

1. **TanStack Query missing.** `ARCHITECTURE.md` targets it; it is not
   installed and `auth` uses services + `useAsyncAction`. DataTable is
   agnostic, but the 4 list views must pick a data pattern (Decision 2).
2. **`Pagination` label quirk:** `labels?.of` is reused for both "Page"
   and "of" (`pagination.tsx:111`), so a custom `of` label corrupts the
   sentence; also no first/last buttons (contrary to the foundation plan
   §8.4). Not blockers; leave or fix opportunistically.
3. **`Checkbox` always renders a `<label>` wrapper** with `min-h-[44px]` —
   unsuitable for dense headers as-is (§7 change).
4. **`EmptyState` hard-codes `role="status"`** — acceptable: in the empty
   state the summary footer is not rendered, so it is the single
   announcement.
5. **`ARCHITECTURE.md` references `shared/types/components.types.ts` and
   `@tanstack/react-query`/`shared/config/constants` query keys** that do
   not exist yet — doc drift, flagged for later cleanup.
6. Management list pages are stubs and no domain modules exist, so there is
   no existing table implementation to reuse or tests to extend.

---

## 9. Implementation order

1. `checkbox.tsx`: add `size` prop (backward compatible).
2. `data-table.tsx`: types → `TableSkeletonRows` → main `DataTable`
   (assembly order: toolbar → table wrapper → table/caption/header/body →
   footer → state branches).
3. `eslint.config.js`: allow `role="region"` in `no-noninteractive-tabindex`.
4. Barrel export in `ui/index.ts`.
5. Showcase demo section in `ComponentsShowcasePage.tsx`.
6. Format, lint, build, manual matrix (§10).

`DataTable` must respect `verbatimModuleSyntax` (use `import type`), export
prop types from the `.tsx`, keep `TData` generic, and contain **zero**
domain vocabulary (no "candidate", "election", etc.).

---

## 10. Verification

No test runner exists yet (Jest/RTL are planned, not installed), so
validation is: `npm run format`, `npm run lint` (includes
`eslint-plugin-jsx-a11y`), `npm run build` (`tsc -b` strict + Vite), plus
this manual matrix on the showcase page and/or a temporary demo view:

| Requirement              | Check                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Different column configs | Two tables with different columns/cell renderers render correctly.                                                                          |
| Sorting (deferred)       | N/A in v1 — no sort UI.                                                                                                                     |
| Filters                  | search + select filters render with labels; changing value calls `onChange`; summary count updates.                                         |
| Page change              | Pagination buttons call `onPageChange`; page buttons disabled appropriately.                                                                |
| Page size change         | Select updates `pageSize`; summary range recalculates.                                                                                      |
| Total from backend       | `total` drives summary, `totalPages`, and empty state when 0.                                                                               |
| Row selection            | toggle one row; select-all (indeterminate when partial); `onSelectionChange` emits correct key set.                                         |
| Loading/skeleton         | `isLoading` → skeleton rows, `aria-busy`, loading announcement, controls disabled.                                                          |
| Empty state              | `total === 0` → `EmptyState` with message + suggested action; toolbar still usable.                                                         |
| Error + retry            | `error` set → `Alert` + `Reintentar` button; clicking calls `onRetry`; clearing error restores the table.                                   |
| Keyboard navigation      | Tab reaches sort buttons, checkboxes, filter controls, pagination; Enter/Space activate; focus visible.                                     |
| aria-live                | Only: loading/summary (status), "Page X of Y" (Pagination), empty (status), error (alert). No double announces.                             |
| Responsive               | At ~375px, table scrolls horizontally inside the fade region; arrow keys scroll when focused; footer/toolbar wrap.                          |
| All four target views    | Build a demo (showcase) using dummy data shaped like candidates/electors/elections/logs; verify generic usage compiles for each column set. |

If Jest/RTL infra is added later, colocate `data-table.test.tsx`
(sorting aria, selection toggling, empty/error/loading branches,
pagination wiring) per `ARCHITECTURE.md` testing conventions.

---

## 11. Questions / Decisions Pending

1. **Backend pagination contract.** Confirm the list endpoints return
   `ApiPaginatedResponse<T>` (`{ items, total, page, pageSize }`) with
   `page` 1-based, before wiring the real views. Also confirm query param
   names for page, page size, sort, and filters (e.g.
   `page`/`pageSize` vs `page`/`per_page`; `sort=name:asc` vs
   `sortBy`/`sortOrder`). `DataTable` itself is agnostic either way.
2. **Data-fetching pattern for the lists.** TanStack Query is planned but
   not installed. Use it (recommended, matches `ARCHITECTURE.md` targets)
   or the current `services` + `useAsyncAction` pattern? Affects the view
   hooks, not `DataTable`.
3. **Cross-page "select all".** Current-page-only in v1. If bulk actions
   must operate across all filtered rows, the backend must expose either an
   ids endpoint for the filtered set or a bulk action that can reference
   the current filter. Confirm before implementing bulk flows.
4. **Default page sizes.** Confirm `[10, 25, 50, 100]` as the default
   `pageSizeOptions`.
5. **Sorting.** **Decided: deferred** — no sorting in v1 ("sin nada de
   ordenamiento de momento"). Revisit when a view needs it.
6. **`hideBelow` responsive column hiding.** **Decided: deferred** — not
   part of v1 until a concrete view needs it (recommended, per "no
   overengineering").
7. **Multi-column sort.** **Decided: deferred** with sorting.
8. **Table container styling.** Adopt the `DesignTokensPage` pattern
   (`rounded-lg border border-neutral-200 bg-white overflow-hidden`);
   confirm no alternate container (striped rows, denser paddings) is
   desired for specific views.
