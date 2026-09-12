# Lista de candidatos — Portal de administración

> Scope: build the management candidates list using the DataTable from
> Task 8 (`feat/ts-105`). Contract, roles, and task boundaries follow
> `docs/DESIGN_SYSTEM.md` and `docs/ARCHITECTURE.md`.

---

## 1. Decisions (confirmed with product owner)

| Topic           | Decision                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Filters         | Two search filters (`studentCode`, `programCode`) mapped to their own query params, plus one `status` select. No invented params.                                                                                                                                                                                                                                                                                           |
| Pagination      | The endpoint returns a plain list (no `total/page/pageSize`). **No backend pagination is invented** — the view renders the full filtered list and hides the DataTable pagination via a new additive `hidePagination` prop. The API wraps the list in a `{ data: [...] }` envelope (confirmed against the live `GET /api/v1/candidates`); the service unwraps it defensively and stays compatible with a bare-array payload. |
| Roles           | List visible to `ADMINISTRATOR` and `AUDITOR`. `Crear candidato`, `Editar` and `Activar/Inactivar` render only for `ADMINISTRATOR`. `Ver detalle` renders for both roles.                                                                                                                                                                                                                                                   |
| Task 33/34 deps | `ROUTES…candidateShow` is added; “Ver detalle” is a disabled reference until Task 34. “Crear candidato” is an enabled reference/integration point until Task 33 wires its modal.                                                                                                                                                                                                                                            |

## 2. Files

New module `src/modules/candidates/`:

| File                             | Responsibility                                                |
| -------------------------------- | ------------------------------------------------------------- |
| `types/candidate.types.ts`       | Domain `Candidate`, `CandidateStatus`, filters types          |
| `types/candidate.dto.ts`         | `CandidateDTO` (dates as strings)                             |
| `mappers/candidate.mapper.ts`    | DTO ↔ domain                                                  |
| `services/candidate.service.ts`  | `getCandidates(filters)` using the existing `apiClient`       |
| `hooks/useCandidates.ts`         | Filters state, debounced fetch, stale-request guard, `reload` |
| `components/CandidatesTable.tsx` | DataTable composition (columns, filters, actions, states)     |

Modified:

| File                                      | Change                                                                       |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`          | `API_ENDPOINTS.candidates.root`; `ROUTES.protected.management.candidateShow` |
| `src/shared/components/ui/data-table.tsx` | Additive `hidePagination?: boolean` (single-page lists)                      |
| `src/pages/management/CandidatesPage.tsx` | `usePage('Candidatos')`, one `h1`, render `<CandidatesTable />`              |

## 3. Data flow

```
CandidatesPage
  └── CandidatesTable (module component)
        └── useCandidates → candidateService.getCandidates → apiClient.get(
                /api/v1/candidates?studentCode&programCode&status )
          filters change → debounce → refetch (stale results ignored)
          Domain → DataTable (rows/total/columns/empty/error/loading)
```

- `normalizeError` maps network/timeout/401/403/business responses; the
  Axios interceptor already handles the `401` redirect and dedupe/retry
  needs are covered by the debounce + stale-request guard.
- State handling is the DataTable's: skeleton (`isLoading`), `Alert` +
  `Reintentar` (`error`/`onRetry`), `EmptyState` with “Limpiar filtros”.

## 4. Status mapping

`ACTIVE` → `Badge variant="success"` text “Activo”; `INACTIVE` → `neutral`
text “Inactivo”. Text always shown (`docs/DESIGN_SYSTEM.md` §4.5).

## 5. Pending integrations

- **Task 33 (create/edit modal):** `Crear candidato` opens nothing yet; its
  `onClick` is the documented integration point. Row “Editar” is a disabled
  reference until the edit modal exists.
- **Task 34 (detail):** route `candidateShow` is registered in `ROUTES`;
  “Ver detalle” is a disabled reference with an accessible name until the
  detail view is built.
- **Activate/Inactivate:** disabled reference (toggle icon) — logic lands in
  its own task.

## 6. Verification

`npm run format` → `npm run lint` → `npm run build`, plus the manual matrix
in the task (initial load, columns, name concatenation, each filter,
combined filters, empty, error/retry, 401/403, actions visibility, create
reference, responsive, keyboard/accessibility).
