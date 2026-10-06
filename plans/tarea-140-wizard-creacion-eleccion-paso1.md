# Tarea 140 — Wizard de creación de elecciones (Paso 1: Información básica)

> Página independiente (no modal) en `ManagementLayout`, con indicador de pasos
> lineal y navegación solo por botones. Cubre el **Paso 1 (Información básica)**
> y deja los pasos 2 (Candidaturas) y 3 (Padrón de votantes) como placeholders no
> navegables hacia adelante. El módulo `src/modules/elections/` **no existe**:
> se crea completo. Estado inicial de la elección: `PENDING`
> (`DESIGN_SYSTEM.md` §15.1).

---

## 1. Decisiones confirmadas

| Tema                   | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contenedor             | Página propia: `ElectionCreatePage` (`/management/elections/new`) y `ElectionEditPage` (`/management/elections/:id/edit`) renderizan `<ElectionWizard />`. Sin modal. **Confirmado.**                                                                                                                                                                                                                                         |
| Reanudación            | Se reutiliza `ROUTES.protected.management.electionEdit` (`/management/elections/:id/edit`): precarga con `GET /api/v1/elections/{id}` y guarda el Paso 1 con el endpoint de edición. **Confirmado.**                                                                                                                                                                                                                          |
| Modo create vs. resume | `ElectionWizard` recibe `electionId?: string`. Sin `id` → create (`POST`); con `id` → resume (`PATCH`). Tras el primer `POST` exitoso el `id` queda en el borrador de sesión y **no se cambia la URL** (evita remount + GET extra); un F5 en `/elections/new` reanuda con `PATCH`.                                                                                                                                            |
| Respuestas             | **Planas, sin envelope `data`** (confirmado): el servicio tipa la respuesta directamente (`apiClient.get<ElectionDetailDTO>`, `apiClient.post<ElectionCreatedDTO>`) y **no** se copia el helper `toDto`/`unwrap` de `candidates`/`electors`/`dashboard`, que existe porque esos endpoints sí envuelven.                                                                                                                       |
| Guardado del Paso 1    | Ocurre **antes de avanzar de paso**: "Siguiente" valida y persiste; "Guardar y salir" valida, persiste y navega a la lista. Es lo que registra la elección en `PENDING` y habilita el guardado modular por fase.                                                                                                                                                                                                              |
| Stepper                | **Propio del módulo** (`ElectionWizardStepper`): `<ol>` lineal, no interactivo, solo el contenido del paso actual visible (sin acordeón, sin panels de otros pasos). El `Stepper` de `shared/components/ui/stepper.tsx` **no se toca** (lo usa `VotingGuideSteps`). **Confirmado.**                                                                                                                                           |
| Progreso               | `Progress` de `shared/components/ui` (`label="Progreso de la creación de la elección"`) + `<ol aria-current="step">`.                                                                                                                                                                                                                                                                                                         |
| Fechas                 | **Nuevo componente compartido `DateTimeField`** (fecha + hora nativas en un solo grupo etiquetado), porque el contrato separa `startDate`/`startTime`. **Confirmado.**                                                                                                                                                                                                                                                        |
| Voto en blanco         | `RadioGroup` Sí/No → `blankVoteEnabled: boolean` (evita el estado "no marcado" invisible de un checkbox en un ajuste crítico del voto).                                                                                                                                                                                                                                                                                       |
| Persistencia           | `sessionStorage` con `readSession`/`writeSession`/`removeSession` (`shared/lib/sessionStorage.ts`). Clave `votium.election.wizard` definida en `election.constants.ts` (el estado es del módulo, no de auth). Se limpia al salir (desmontaje del wizard, con la limpieza **diferida a un macrotask** para no perderla con el doble montaje de StrictMode en desarrollo; un `F5` no desmonta, así que reanuda) y tras guardar. |
| Validación de fechas   | `start` (fecha+hora) **> ahora** (error en `startDate`); `end` (fecha+hora) **> start** (error en `endDate`). Ambas por `superRefine` (verificado disponible en Zod 4.5.4). **Confirmado.**                                                                                                                                                                                                                                   |
| Errores                | 400 con `details`/`errors` → `applyServerErrors` por campo; 400 sin campos → `Alert` raíz con `ERROR_MESSAGES.electionInvalidData`; 403 → `electionRequiresAdmin`; 404 (precarga) → `electionNotFound` + "Reintentar"; 409 → `electionNameConflict`. 401 lo resuelve el interceptor.                                                                                                                                          |
| Permisos               | `AuthGuard allowedRoles={[ADMINISTRATOR]}` en `elections/new` y `elections/:id/edit`, con `redirectTo` a la lista (patrón `electors/import`). **Confirmado.**                                                                                                                                                                                                                                                                 |
| Fuera de alcance       | Lista de elecciones (`ElectionsPage` sigue siendo placeholder; "Guardar y salir" navega allí), `candidacies`/`statusHistory`/`registeredVoters` del detalle, pasos 2 y 3, `PATCH` de activación/publicación, y confirmación de duplicados al navegar con cambios sin guardar.                                                                                                                                                 |

---

## 2. Contrato backend

Base: `{VITE_API_URL}`.

### 2.1 Crear (Paso 1, deja la elección en `PENDING`)

`POST /api/v1/elections`

```jsonc
{
  "name": "Elección de Consejo Estudiantil",
  "description": "Elección anual del consejo estudiantil.",
  "startDate": "2026-08-29", // YYYY-MM-DD
  "startTime": "15:00:00", // HH:mm:ss
  "endDate": "2026-08-30", // YYYY-MM-DD
  "endTime": "15:00:00", // HH:mm:ss
  "blankVoteEnabled": true,
}
```

Éxito: **201** con el recurso plano, sin envelope → `{ "id": "uuid" }`. `createElection` devuelve `string` con ese id.

| Status | Significado                 | Manejo frontend                                                                                     |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------------- |
| 400    | Invalid request data        | `applyServerErrors` → campos; sin `fields` → `Alert` raíz con `ERROR_MESSAGES.electionInvalidData`. |
| 401    | Authentication is required  | Interceptor (`axios.ts`) → redirect. Sin segundo toast.                                             |
| 403    | Requires ADMINISTRATOR role | `ERROR_MESSAGES.electionRequiresAdmin` (caso teórico: ruta ya gateada).                             |
| 409    | Election name conflict      | `ERROR_MESSAGES.electionNameConflict` en `Alert` raíz.                                              |

### 2.2 Detalle (precarga del Paso 1 al reanudar)

`GET /api/v1/elections/{id}` → 200, recurso plano (sin envelope `data`). Campos usados en esta tarea:

```jsonc
{
  "id": "uuid",
  "name": "...",
  "description": "...",
  "startDate": "2026-08-29",
  "startTime": "15:00:00",
  "endDate": "2026-08-30",
  "endTime": "15:00:00",
  "currentStatus": "PENDING", // ojo: la clave del estado es `currentStatus`, no `status`
  "blankVoteEnabled": true,
  "createdAt": "2026-08-29T15:00:00.000Z",
  "statusHistory": [{ "status": "PENDING", "timestamp": "..." }],
  "candidacies": [
    {
      "id": "uuid",
      "positionNumber": 1,
      "imageUrl": null,
      "createdAt": "...",
      "candidate": { "id": "uuid", "firstName": "Juan", "lastName": "Garcia" },
    },
  ],
  "registeredVoters": 1250,
}
```

`statusHistory`, `candidacies` y `registeredVoters` **se ignoran** en esta tarea (pasos 2 y 3) — no se tipan todavía.

| Status | Manejo frontend                                                    |
| ------ | ------------------------------------------------------------------ |
| 403    | `ERROR_MESSAGES.electionRequiresAdmin`                             |
| 404    | `ERROR_MESSAGES.electionNotFound` + `Alert` con botón "Reintentar" |
| 401    | Interceptor                                                        |

### 2.3 Editar Paso 1 (reanudación)

`PATCH /api/v1/elections/{id}` con **el mismo body** de §2.1. Respuesta plana (no se usa el cuerpo). Éxito = resolución de `apiClient`; errores idénticos a §2.1. Verbo **confirmado con el backend**.

---

## 3. Archivos

### 3.1 Nuevos — módulo `elections`

```
src/modules/elections/
├── index.ts
├── election.constants.ts
├── components/{index.ts, ElectionWizard.tsx, ElectionWizardStepper.tsx,
│               ElectionBasicInfoStep.tsx, ElectionWizardPlaceholder.tsx}
├── hooks/{index.ts, useElection.ts, useElectionWizardDraft.ts}
├── mappers/{index.ts, election.mapper.ts}
├── schemas/{index.ts, election-basic-info.schema.ts}
├── services/{index.ts, election.service.ts}
└── types/{index.ts, election.dto.ts, election.types.ts}
```

| Archivo                                    | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `election.constants.ts`                    | `ELECTION_WIZARD_SESSION_KEY = 'votium.election.wizard'`, `ELECTION_WIZARD_STEPS` (3 pasos: `basic-info` \| `candidacies` \| `electoral-roll`, con `title` y `description`) y `ELECTION_STATUS_LABELS` (5 estados).                                                                                                                                                                                                                                                                             |
| `types/election.types.ts`                  | `ElectionStatusKey` (`PENDING` \| `CREATED` \| `ACTIVE` \| `CLOSED` \| `PUBLISHED`), `ElectionStepId`, `ElectionBasicInfo` (dominio), `ElectionDraft { id, currentStatus, basicInfo, createdAt: Date }`, `ElectionWizardDraft { electionId, currentStep, values }`.                                                                                                                                                                                                                             |
| `types/election.dto.ts`                    | `ElectionCreatePayloadDTO` (los 7 campos, `string`/`boolean`), `ElectionCreatedDTO { id: string }` (respuesta de `POST`, plana), `ElectionDetailDTO` (respuesta de `GET`, plana; solo los campos usados). Sin tipos `*ResponseDTO`: no hay envelope.                                                                                                                                                                                                                                            |
| `mappers/election.mapper.ts`               | `toCreatedId(dto)`, `toDraft(dto)` → `ElectionDraft`, `toBasicInfoValues(dto)` → valores de formulario (**`"15:00:00"` → `"15:00"`**), `toCreatePayload(values)` → payload (**`"15:00"` → `"15:00:00"`**), `toStatusKey(value)` con fallback `PENDING` (mismo criterio defensivo que `dashboardMapper.toStatusCounts`).                                                                                                                                                                         |
| `services/election.service.ts`             | `getElection(id): Promise<ElectionDraft>` → `apiClient.get<ElectionDetailDTO>(`${API_ENDPOINTS.elections.root}/${id}`)` y `electionMapper.toDraft(data)` (respuesta plana: **sin** helper `toDto`, a diferencia de `elector.service.ts:49-61`); `createElection(payload): Promise<string>` → `apiClient.post<ElectionCreatedDTO>(API_ENDPOINTS.elections.root, payload)` y devuelve `data.id`; `updateElection(id, payload): Promise<void>` → **`apiClient.patch`** (`${root}/${id}`, payload). |
| `hooks/useElection.ts`                     | Réplica de `useElector`: `{ election, isLoading, error, reload }` con guarda `active` y `normalizeError`.                                                                                                                                                                                                                                                                                                                                                                                       |
| `hooks/useElectionWizardDraft.ts`          | `useElectionWizardDraft()` → `{ draft, saveDraft, setStep, clearDraft }` sobre `readSession`/`writeSession`/`removeSession`; ignora borrados corruptos y si el `electionId` guardado no coincide con el de la ruta (evita precargar datos de otra elección).                                                                                                                                                                                                                                    |
| `schemas/election-basic-info.schema.ts`    | `basicInfoSchema` (ver §4) + `ELECTION_NAME_MAX_LENGTH = 150`, `ELECTION_DESCRIPTION_MAX_LENGTH = 500`, `DATE_PATTERN`, `TIME_PATTERN`, `toApiTime()` / `toFormTime()` si se decide aislar la conversión.                                                                                                                                                                                                                                                                                       |
| `components/ElectionWizardStepper.tsx`     | Indicador lineal: `Progress` + `<ol>` con `<li aria-current="step">` en el actual, icono `Check` + sr-only "Completado" en los previos, número + sr-only "Pendiente" en los siguientes. **Sin `button`/`onClick`**: la navegación es exclusiva de los botones del wizard.                                                                                                                                                                                                                       |
| `components/ElectionBasicInfoStep.tsx`     | Formulario del Paso 1 (solo presentación). Recibe `form: UseFormReturn<ElectionBasicInfoFormData>` e `isSaving`. Renderiza los 7 campos, `Fieldset`/`legend` "Información de la elección" y la lista `FORM_FIELDS` para foco al primer inválido.                                                                                                                                                                                                                                                |
| `components/ElectionWizardPlaceholder.tsx` | Placeholder de los pasos 2 y 3: título del paso, `Note variant="info"` indicando que se habilitará en una tarea posterior y que el guardado remoto aún no está disponible.                                                                                                                                                                                                                                                                                                                      |
| `components/ElectionWizard.tsx`            | Contenedor: `useForm` + `zodResolver(basicInfoSchema)`, precarga (resume: `useElection` → `reset`; create: borrador de sesión → `reset`), estado del paso actual, `useAsyncAction` de guardado, navegación, foco/anuncio, `Alert` raíz y `Alert` de estado no editable. Ver §5.                                                                                                                                                                                                                 |

### 3.2 Nuevos — shared

| Archivo                                        | Responsabilidad                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/date-time-field.tsx` | Control compuesto (fecha + hora) sobre `Field`: label visible ligado al input de fecha, `label.sr-only` "Hora" para el input de hora, `helper`/`error` (`role="alert"`) comunes, `aria-invalid` + `aria-describedby` en ambos inputs, `min` opcional en fecha, layout `grid grid-cols-1 gap-3 sm:grid-cols-2`. Solo tokens existentes; sin componente de calendario. |
| `ui/index.ts`                                  | `export { DateTimeField } from './date-time-field'` + `export type { DateTimeFieldProps }`.                                                                                                                                                                                                                                                                          |

### 3.3 Modificados

| Archivo                                       | Cambio                                                                                                                                                                                                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`              | Añadir `elections: { root: '/api/v1/elections' }` a `API_ENDPOINTS` y 4 claves a `ERROR_MESSAGES`: `electionNameConflict`, `electionRequiresAdmin`, `electionNotFound`, `electionInvalidData`. **Sin** claves nuevas en `ROUTES` (ya existen `electionCreate` y `electionEdit`). |
| `src/routes/index.tsx`                        | Envolver `elections/new` y `elections/:id/edit` con `<AuthGuard allowedRoles={[USER_ROLES.ADMINISTRATOR]} redirectTo={ROUTES.protected.management.elections}>` (patrón `electors/import:252-261`).                                                                               |
| `src/pages/management/ElectionCreatePage.tsx` | Sustituir el `PagePlaceholder` por: `usePage('Crear elección')` + `Link` "Volver a la lista de elecciones" (`ROUTES.protected.management.elections`, patrón `ElectorsImportPage.tsx:12-23`) + `<h1>` + `<ElectionWizard />`.                                                     |
| `src/pages/management/ElectionEditPage.tsx`   | Igual que el anterior con `usePage('Editar elección')`, leyendo `useParams().id` y `<ElectionWizard electionId={id} />`. `h1` = "Editar elección".                                                                                                                               |
| `src/modules/elections/**` (barrels)          | `index.ts` de cada subcarpeta + `src/modules/elections/index.ts` reexportando `ElectionWizard` (el resto queda interno; solo se exporta lo que las páginas usan).                                                                                                                |

### 3.4 Sin cambios (deliberado)

`shared/components/ui/stepper.tsx`, `progress.tsx`, `usePage.ts`, `apply-server-errors.ts`, `map-validation-errors.ts`, `normalize.ts`, `dashboard.constants.ts` (los módulos son autónomos: se duplica el vocabulario de estados en `election.constants.ts`, **no** se importa de `dashboard`), `ElectionsPage.tsx` (otra tarea), `ComponentsShowcasePage.tsx`.

---

## 4. Esquema y validación (Zod)

`basicInfoSchema` (`z.object({...}).superRefine(...)`), mensajes en español junto al campo (`DESIGN_SYSTEM.md` §11.1). Tipo: `ElectionBasicInfoFormData = z.infer<typeof basicInfoSchema>`.

| Campo              | Regla                                      | Mensaje                                                                                |
| ------------------ | ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `name`             | `trim`, `min(1)`, `max(150)`               | "El nombre es obligatorio" / "El nombre no puede superar los 150 caracteres"           |
| `description`      | `trim`, `min(1)`, `max(500)`               | "La descripción es obligatoria" / "La descripción no puede superar los 500 caracteres" |
| `startDate`        | `min(1)` + `regex(DATE_PATTERN)`           | "Selecciona la fecha de inicio" / "La fecha de inicio no es válida"                    |
| `startTime`        | `min(1)` + `regex(TIME_PATTERN)` (`HH:mm`) | "Selecciona la hora de inicio" / "La hora de inicio no es válida"                      |
| `endDate`          | ídem `startDate`                           | "Selecciona la fecha de fin" / "La fecha de fin no es válida"                          |
| `endTime`          | ídem `startTime`                           | "Selecciona la hora de fin" / "La hora de fin no es válida"                            |
| `blankVoteEnabled` | `boolean` (default `true`)                 | —                                                                                      |

`superRefine` (se ejecuta solo si los formatos son válidos) añade los issues con `ctx.addIssue` en:

| Regla                                       | Path            | Mensaje                                                                 |
| ------------------------------------------- | --------------- | ----------------------------------------------------------------------- |
| `startDate + startTime > now`               | `['startDate']` | "La fecha y hora de inicio deben ser posteriores al momento actual"     |
| `endDate + endTime > startDate + startTime` | `['endDate']`   | "La fecha y hora de fin deben ser posteriores al inicio de la elección" |

Los errores cruzados se anclan en la **ruta primaria del grupo** (`startDate` / `endDate`) porque `DateTimeField` es un control de grupo: es el path que recibe el mensaje en el `Alert` del campo. Además, el input de fecha de inicio recibe `min={hoy en ISO}` para que el selector nativo no permita fechas pasadas.

---

## 5. Componentes

### 5.1 `ElectionWizard` (`{ electionId?: string }`)

- Modo: `electionId ? 'resume' : 'create'`.
- **`useForm`**: `mode: 'onTouched'` — la validación aparece en cuanto se deja un campo, sin esperar al primer envío (los errores de fecha/hora se ven en el campo en el momento en que ocurren).
- El padre **no** lee `formState`: los errores se consumen en el hijo con `useFormState` (trampa del React Compiler, ver §5.3).
- **Precarga** (`useEffect` + `reset`, patrón `ElectorFormModal.tsx:115-117`):
  - resume → `useElection(electionId)`: `isLoading` → `role="status"` + `SkeletonText`; `error` → `Alert variant="error"` con helper local `electionErrorMessage(error)` (403/404) + "Reintentar"; detalle → `reset(electionMapper.toBasicInfoValues(election))` **+ `trigger()`**: un valor ya guardado que hoy sea inválido (p. ej. `startDate` en el pasado) se señala en el campo al entrar, no en el primer envío.
  - create → borrador de sesión (`draft.values`) si existe; si no, `blankVoteEnabled: true` y el resto vacío.
- **Guardado**: `useAsyncAction` con `values: ElectionBasicInfoFormData` → payload vía `electionMapper.toCreatePayload(values)` → `electionId ? updateElection(electionId, payload) : createElection(payload)` (en create, el `id` devuelto se guarda en `setElectionId` local **y** en el borrador de sesión; a partir de ahí las llamadas siguientes usan `PATCH`).
  - `onSuccess`: `notify.success(electionId ? 'Elección actualizada correctamente' : 'Elección creada en estado Pendiente')`; en "Siguiente" avanza de paso; en "Guardar y salir" limpia el borrador y `navigate(ROUTES.protected.management.elections)`.
  - `onError`: `applyServerErrors(err, setError, FORM_FIELDS)`; `root.serverError` → `Alert variant="error"` al inicio del formulario.
- **Navegación** (`ELECTION_WIZARD_STEPS`): índice `currentStep` en `useState`, inicializado desde `draft.currentStep` y acotado a pasos válidos. Al cambiar de paso: `requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: false }))` sobre el `<h2 tabIndex={-1}>` del paso + `<p role="status" aria-live="polite" className="sr-only">Paso {i+1} de 3: {título}</p>`.
- Botonera (dentro del `<form id="election-wizard-form" noValidate>`, layout `grid grid-cols-1 gap-2 border-t border-neutral-200 pt-4 sm:flex sm:items-center sm:justify-between`):
  - "Atrás" `variant="secondary"` icono `ArrowLeft`, `disabled` en el paso 1.
  - "Guardar y salir" `variant="ghost"` — **solo en el Paso 1**; `type="button"` + `onClick={handleSubmit(onSaveAndExit, onInvalid)}`.
  - "Siguiente" `variant="primary"` icono `ArrowRight` — `type="submit"` en el Paso 1 (permite enviar con Enter); `disabled` cuando el paso actual o el siguiente es placeholder (pasos 2 y 3).
  - Los tres con `disabled={isSaving}`; el de envío con `isLoading` + `loadingText="Guardando…"`.
- Submit inválido: foco al primer campo inválido con el helper `hasErrorAtPath` + `document.getElementById(id).focus()` **sin** `preventScroll: true` (desviación sobre `ElectorFormModal`): sin el scroll automático del navegador el campo con error queda fuera de pantalla y no se ve dónde falla.
- Si en modo resume `election.currentStatus !== 'PENDING'` → `Alert variant="warning"` "Esta elección ya no está en estado Pendiente. Solo las elecciones pendientes pueden completarse desde el wizard." y formulario de solo lectura (`fieldset disabled`).
- Jerarquía: `h1` en la página, `h2` en el título del paso (no usar `CardTitle`, que es `h3`), `h3` solo si hiciera falta.

### 5.2 `ElectionWizardStepper`

Props `{ steps: readonly WizardStep[]; currentIndex: number }`. Estructura: `Progress value={((currentIndex + 1) / steps.length) * 100}` + `<ol className="...">`; cada `<li>` muestra el número o el icono `Check`, el `title`, y texto sr-only del estado ("Completado" / "Paso actual" / "Pendiente"). `aria-current="step"` en el actual. Sin `role="tablist"` ni `button` (no es un widget de tabs; no hay navegación directa).

### 5.3 `ElectionBasicInfoStep` (markup)

`grid gap-4 sm:grid-cols-2` (1 columna en móvil), `Input`/`Textarea`/`DateTimeField`/`RadioGroup` existentes:

| Campo               | Control                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nombre              | `Input id="name"` `required` `maxLength={150}`                                                                                                                                 |
| Descripción         | `Textarea id="description"` `required` `rows={4}` `maxLength={500}`                                                                                                            |
| Inicio (fecha+hora) | `DateTimeField id="startDate" label="Fecha y hora de inicio"` + `dateProps.min={hoy}`                                                                                          |
| Fin (fecha+hora)    | `DateTimeField id="endDate" label="Fecha y hora de fin"`                                                                                                                       |
| Voto en blanco      | `RadioGroup` `options=[{value:'true',label:'Sí, permitir voto en blanco'},{value:'false',label:'No, el voto es obligatorio'}]`                                                 |
| Accesibilidad       | `Field`/`Textarea`/`Input` ya emiten `aria-invalid`, `aria-describedby` y `role="alert"` (`field.tsx:57-65`). `RadioGroup` es `fieldset`/`legend` nativo con un solo tab stop. |

Cableado RHF: los 4 campos de fecha/hora usan `Controller` (`dateValue`/`onDateChange`/`timeValue`/`onTimeChange`), porque cada campo lógico son **dos** inputs físicos; `name`, `description` y `blankVoteEnabled` usan `register`.

> **React Compiler (activo en `vite.config.ts`): no leer `formState.errors` de `form` en un componente hijo.** El compilador memoriza `<ElectionBasicInfoStep form={form} />` y `form` es un objeto estable de RHF, así que React hace _bailout_ y el hijo **no** re-renderiza cuando cambian los errores: al pulsar "Siguiente"/"Guardar y salir" solo saltaba el foco al primer campo inválido, sin borde rojo ni mensaje, y el `trigger()` de la reanudación tampoco se veía. El hijo se suscribe por su cuenta con `const { errors } = useFormState({ control })` (RHF mantiene ahí su propio `useState` + `_subscribe`), de modo que repinta los campos inválidos con independencia de lo que haga el padre.

`FORM_FIELDS` (paths RHF, en orden de tabulación) → `id` del elemento a enfocar:

```
name | description | startDate → #startDate-date | startTime → #startDate-time
     | endDate     → #endDate-date  | endTime   → #endDate-time
blankVoteEnabled → (radio, sin foco manual: lo cubre el primer inválido de arriba)
```

### 5.4 `DateTimeField` (shared)

```
interface DateTimeFieldProps {
  id?: string                     // base; genera `${id}-date` y `${id}-time`
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  required?: boolean
  dateValue: string               // YYYY-MM-DD
  timeValue: string               // HH:mm
  onDateChange: (value: string) => void
  onTimeChange: (value: string) => void
  dateProps?: ComponentPropsWithoutRef<'input'>   // p.ej. min
  timeProps?: ComponentPropsWithoutRef<'input'>
  containerClassName?: string
}
```

Componente **controlado** (no `forwardRef`) porque RHF gestiona los valores. Reutiliza `Field` (label + `*-helper`/`*-error` con `role="alert"`) y las clases base de `Input` (`h-11 …`) replicadas para los dos `<input type="date">` / `<input type="time">`, con `<label className="sr-only" htmlFor={`${id}-time`}>Hora</label>` para nombrar el input de hora. `aria-describedby` apunta al helper/error del grupo en ambos inputs.

---

## 6. Flujo de datos

```
ElectionCreatePage (/management/elections/new, AuthGuard ADMINISTRATOR)
  └─ ElectionWizard (sin id)
       ├─ useElectionWizardDraft → sessionStorage 'votium.election.wizard'
       └─ ElectionBasicInfoStep (useForm + zodResolver(basicInfoSchema))
            │ "Siguiente" | "Guardar y salir" → handleSubmit
            │   válido  → electionMapper.toCreatePayload → createElection | updateElection
            │             ├─ POST  /api/v1/elections       (create, 1ª vez) → id plano en la respuesta → setElectionId + borrador
            │             ├─ PATCH /api/v1/elections/{id}  (create posterior / resume)
            │             └─ GET  /api/v1/elections/{id}   (solo resume: precarga)
            │   inválido → foco al primer campo con error (role="alert" en Field)
            └─ errores 400/409 → applyServerErrors → campo o Alert raíz

ElectionEditPage (/management/elections/:id/edit, AuthGuard ADMINISTRATOR)
  └─ ElectionWizard electionId={id}
       └─ useElection(id) → ElectionDraft → reset(toBasicInfoValues(dto))
```

---

## 7. UX / Accesibilidad / Responsive

- Un solo `<main>` por página (lo aporta `ManagementLayout`); `usePage` mueve el foco a `#main-content` y actualiza `document.title` en la navegación entre rutas (`usePage.ts`), sin robar foco en la carga inicial.
- Foco al `h2` del paso al avanzar/retroceder (`tabIndex={-1}`) + anuncio `role="status"`/`aria-live="polite"` **una vez por cambio de paso** (`DESIGN_SYSTEM.md` §20.8–§20.9).
- Errores: junto al campo con `role="alert"` (`Field`), `aria-invalid` y `aria-describedby`; errores del servidor por campo vía `applyServerErrors`; error raíz en `Alert variant="error"`. El toast nunca es el único canal (§20.9).
- `fieldset`/`legend` en el formulario y en el grupo de voto en blanco; un `h1` por página sin saltos de nivel.
- Targets ≥ 44 px: `RadioGroup` (`min-h-[44px]`), botones `size="md"` del wizard y `DateTimeField` con inputs `h-11`.
- Indicador de paso sin depender del color: icono `Check` + texto sr-only "Completado" (`DESIGN_SYSTEM.md` §15.1, "el color no puede ser el único indicador").
- Responsive: layout del wizard en una columna con `max-w-3xl`; la botonera pasa a `grid` apilado en móvil y `flex` justificada desde `sm`; `DateTimeField` a 1 columna en móvil (2 en `sm`); sin tablas.
- Anti doble envío: `useAsyncAction` + `disabled`/`isLoading` en los tres botones.
- Checklist §20.15 (10 puntos) antes de dar por cerrada la tarea; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

---

## 8. Verificación

`npm run format` → `npm run lint` → `npm run build`.
**No hay runner de tests instalado** (no existe script `test` en `package.json`; la sección _Testing_ de `ARCHITECTURE.md` es aspiracional) → la cobertura es manual.

1. **Guardas de rol**: con `AUDITOR`, `/management/elections/new` y `/elections/:id/edit` redirigen a la lista; con `ADMINISTRATOR` cargan.
2. **Crear (POST)**: `/management/elections/new` → completar el Paso 1 → "Siguiente" → una sola llamada `POST /api/v1/elections` con el body exacto de §2.1 (`startTime`/`endTime` en `HH:mm:ss`) → toast "Elección creada en estado Pendiente" → avanza al paso 2 (placeholder) con el foco en su `h2`.
3. **Guardar y salir**: el mismo flujo con "Guardar y salir" → toast + navega a `/management/elections`; el `sessionStorage` queda sin la clave `votium.election.wizard`.
4. **Continuidad**: repetir el guardado, hacer F5 en `/management/elections/new` → se restauran paso y valores del borrador y el guardado siguiente usa `PATCH /api/v1/elections/{id}` (no un segundo `POST`).
5. **Reanudación**: `/management/elections/:id/edit` de una `PENDING` → `GET /api/v1/elections/{id}` (respuesta plana) → campos precargados (fechas/horas en `HH:mm`) → guardar → `PATCH` y el valor persiste.
6. **Validación frontend**: nombre/descripción vacíos, fecha/hora incompletas, `start` en el pasado y `end` anterior a `start` → error junto al campo + foco en el primero con error.
7. **Errores backend**: 409 (nombre duplicado) → `Alert` raíz "Ya existe una elección con ese nombre."; 400 con `details` → error en el campo señalado; 400 sin detalles → `Alert` raíz con `electionInvalidData`; 401 → redirect sin doble toast; 403/404 → mensajes `electionRequiresAdmin` / `electionNotFound`.
8. **Estado no editable**: `/elections/:id/edit` de una elección `CREATED` → `Alert` de advertencia + formulario deshabilitado.
9. **a11y**: recorrido solo con teclado (crear → siguiente → atrás), `role="status"` anuncia "Paso N de 3" una vez por cambio, errores con `role="alert"`, un `h1` por página y sin saltos de nivel.
10. **Responsive**: ~375 px (una columna, botonera apilada, legible), ~768 px y ~1280 px (contenido centrado, sin desbordes).
11. **Verificado con harness efímero** (jsdom + React 19 + React Compiler reales, montando `ElectionWizard` con un mock de API en el puerto del `.env`; se elimina tras usar): vacío → 6 campos con `aria-invalid` + `border-error-500` y 4 mensajes; fechas pasadas → error cruzado en `startDate` con foco en `#startDate-date`; 400 con `details` → error en el campo señalado (`description`); 400 sin detalles → `Alert` raíz `electionInvalidData`; 409 → `Alert` raíz de nombre duplicado; 201 → avanza al paso 2 y el borrador guarda el `electionId` real; reanudación con fechas vencidas → error al entrar. Con el hijo leyendo `form.formState.errors` el mismo harness daba `aria-invalid=0 red=0 alerts=[]` en todos los casos (solo el foco se movía).
