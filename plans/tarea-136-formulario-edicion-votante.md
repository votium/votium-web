# Tarea 136 — Formulario de edición de votante

> Modal de edición de votante (solo `ADMINISTRATOR`) disparado desde la fila de
> `ElectorsTable`. Réplica del patrón de candidatos (Tareas 131/162, ya
> implementado: `CandidateFormModal.tsx` + `applyServerErrors`). Precarga
> automática vía `useElector`/`getElector`, submit con `PUT /api/v1/electors/{id}`,
> toast de éxito y refresco de la lista. **Solo edición**: sin alta individual ni
> eliminación (la desactivación es la Tarea 143).

---

## 1. Decisiones confirmadas

| Tema                | Decisión                                                                                                                                                                                                                                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contenedor          | **Modal** (`ElectorFormModal`) tipo `CandidateFormModal`, disparado por el botón `Pencil` de `ElectorsTable`. No se crea ruta de edición. **Confirmado con el usuario.**                                                                                                                                                                                                |
| Precarga            | Al abrir el modal se ejecuta `useElector(electorId)` → `getElector(id)` → `GET /api/v1/electors/{id}` para precargar **todos** los campos, incluido `identification` (ausente en el DTO de lista). Estados: carga (skeleton) / error (Alert + Reintentar) / formulario. **Confirmado.**                                                                                 |
| `studentCode`       | Campo **deshabilitado** (valor informativo precargado) pero **incluido en el payload** PUT, tomado del detalle. En RHF el input `disabled` no viaja en `data`, por lo que el submit recompone `studentCode: data.studentCode ?? detail.studentCode`. El schema lo tipa como `optional`. **Confirmado.**                                                                 |
| `status`/`isActive` | No forman parte del formulario ni del payload PUT (el estado se gestiona con Activar/Desactivar, Tarea 143).                                                                                                                                                                                                                                                            |
| Punto de disparo    | Solo desde la tabla (`Pencil` en `RowActions`, hoy deshabilitado en `ElectorsTable.tsx:54-65`). La vista de detalle permanece de solo lectura. **Confirmado.**                                                                                                                                                                                                          |
| Roles               | Botón visible y habilitado solo para `ADMINISTRATOR` (gate `canManage` existente). `AUDITOR` no lo ve.                                                                                                                                                                                                                                                                  |
| Errores (precarga)  | 400 → `ERROR_MESSAGES.electorInvalidIdFormat`; 403 → `electorRequiresAdmin`; 404 → `electorNotFound`; resto → `error.message`; 401 lo resuelve el interceptor. Mismo helper local que `ElectorDetailView`.                                                                                                                                                              |
| Errores (submit)    | `applyServerErrors(err, setError, FORM_FIELDS)` (patrón `CandidateFormModal.tsx:191-198`): 400/409 con `fields` → error junto al campo (`email`, `studentCode`, `identification`, …); sin `fields` → `Alert` raíz `root.serverError` (409 sin campos cae en `ERROR_MESSAGES.conflict` vía `normalize`). 401 → interceptor; 403/404 → mensajes existentes de `elector*`. |
| Refresco / cache    | Tras éxito: cerrar modal + `notify.success('Votante actualizado correctamente')` + `onSuccess()` → `reload()` de `useElectors`. Sin actualización optimista (patrón proyecto).                                                                                                                                                                                          |
| Carga / doble envío | `useAsyncAction` + botón submit `isLoading` + `loadingText="Guardando…"`; cierre del modal bloqueado durante la llamada vía `disabled` en botones (el `Modal` no bloquea internamente).                                                                                                                                                                                 |
| Validación frontend | `firstName`/`lastName` requeridos (trim, máx. 100). `identification`: solo dígitos, máx. 30. `studentCode` (información, no editable): 9 dígitos. `programCode`: exactamente 4 dígitos. `email`: validado con `z.email()`. Misma convención que candidatos (Tarea 131) y `login.schema.ts`.                                                                             |
| Constantes          | Sin claves nuevas en `ERROR_MESSAGES` ni `API_ENDPOINTS` (usa `electors.root`). El 409 duplicado queda cubierto por `applyServerErrors` (por campo) o por `ERROR_MESSAGES.conflict` (raíz).                                                                                                                                                                             |

---

## 2. Contrato backend

`PUT {VITE_API_URL}/api/v1/electors/{id}` (id = UUID)

Request body:

```jsonc
{
  "firstName": "...",
  "lastName": "...",
  "identification": "...",
  "studentCode": "...",
  "programCode": "...",
  "email": "...",
}
```

Respuesta exitosa: **200** `{ "message": "Elector updated successfully.", "data": { "id": "uuid" } }` → el cuerpo se ignora; `updateElector` retorna `Promise<void>` (éxito = resolución de `apiClient`).

| Status | Significado                                           | Manejo frontend                                                                                                            |
| ------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 400    | Payload o identificador inválido                      | `applyServerErrors` → campos o `Alert` raíz (si `fields` no vienen, mensaje genérico de `normalize`).                      |
| 401    | Autenticación requerida                               | Interceptor (`axios.ts` `handleUnauthorized`) → redirect. Sin segundo toast.                                               |
| 403    | Requiere rol `ADMINISTRATOR`                          | `ERROR_MESSAGES.electorRequiresAdmin` (caso teórico: botón ya gateado).                                                    |
| 404    | Votante no encontrado                                 | `ERROR_MESSAGES.electorNotFound`.                                                                                          |
| 409    | Duplicado (`email`, `studentCode` o `identification`) | Si el backend manda `details`/`errors` con campo → error junto al campo; si no, `ERROR_MESSAGES.conflict` en `Alert` raíz. |

---

## 3. Archivos

### Nuevos

| Archivo                                                | Responsabilidad                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/schemas/elector-form.schema.ts`  | Schema Zod `updateElectorSchema` (variante única, solo edición) + constantes `NAME_MAX_LENGTH`, `IDENTIFICATION_MAX_LENGTH` y helper `codeField(regex, message)` (réplica de `candidate-form.schema.ts:4-16`, ya que los módulos son autónomos y no importan entre sí). Tipo `UpdateElectorFormData` con `studentCode` opcional. |
| `src/modules/electors/schemas/index.ts`                | Barrel: exporta `updateElectorSchema`, `UpdateElectorFormData`, constantes.                                                                                                                                                                                                                                                      |
| `src/modules/electors/components/ElectorFormModal.tsx` | Modal de edición. Props: `electorId`, `open`, `onOpenChange`, `onSuccess`. Precarga con `useElector(electorId)` (carga/error/formulario), `useForm` + `zodResolver`, submit con `updateElector` + `applyServerErrors`, foco al primer campo inválido. Réplica del `CandidateFormModal` transicional a envio de detalle.          |

> El módulo `electors` no tiene carpeta `schemas/`; se crea ahora siguiendo la estructura de `src/modules/candidates/schemas/`.

### Modificados

| Archivo                                             | Cambio                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/types/elector.dto.ts`         | Añadir `UpdateElectorPayload { firstName; lastName; identification; studentCode; programCode; email }` (todos `string`).                                                                                                                                                                                                                                                                                         |
| `src/modules/electors/types/index.ts`               | Re-exportar `UpdateElectorPayload`.                                                                                                                                                                                                                                                                                                                                                                              |
| `src/modules/electors/services/elector.service.ts`  | Añadir `updateElector(id: string, payload: UpdateElectorPayload): Promise<void>` → `apiClient.put(\`${API_ENDPOINTS.electors.root}/${id}\`, payload)`. Éxito = resolución del `apiClient` (cuerpo ignorado). Sin mapper (respuesta de solo ids). No cambian el resto de funciones.                                                                                                                               |
| `src/modules/electors/services/index.ts`            | Exportar `updateElector`.                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/modules/electors/components/ElectorsTable.tsx` | Habilitar el botón `Pencil` (`:54-65`): quitar `disabled` y el Tooltip "(tarea futura)" → "Editar votante". Pasar `onEdit` a `RowActions` (patrón `CandidatesTable.tsx:26-36,123-127`). Añadir `editingElector: Elector \| null` y render condicional de `<ElectorFormModal key={editingElector.id} … onSuccess={reload} />` (patrón `CandidatesTable.tsx:242-251`, `ElectorsTable` ya controla `statusTarget`). |
| `src/modules/electors/components/index.ts`          | Exportar `ElectorFormModal`.                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/modules/electors/index.ts`                     | Exportar `ElectorFormModal`, `updateElector` y los tipos/schemas nuevos.                                                                                                                                                                                                                                                                                                                                         |

Sin cambios en: `constants.ts`, `routes/index.tsx`, `useElectors`, `useElector`, `normalize.ts`, `Modal`, `Input`, `formatters.ts`.

---

## 4. Esquema y validación (Zod)

`updateElectorSchema` (mensajes en español, junto al campo — `DESIGN_SYSTEM.md` §11.1):

| Campo            | Regla                                                               | Mensaje de error                                                                                                   |
| ---------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `firstName`      | `trim`, `min(1)`, `max(100)`                                        | "El nombre es obligatorio" / "El nombre no puede superar los 100 caracteres"                                       |
| `lastName`       | `trim`, `min(1)`, `max(100)`                                        | "El apellido es obligatorio" / "…los 100 caracteres"                                                               |
| `identification` | `regex(/^\d+$/)`, `max(30)`                                         | "El número de identificación solo debe contener dígitos (sin letras ni puntos)" / "…los 30 caracteres"             |
| `studentCode`    | `optional` (valor informativo deshabilitado; se completa en submit) | —                                                                                                                  |
| `programCode`    | `regex(/^\d{4}$/)`                                                  | "El código de programa debe tener exactamente 4 dígitos (solo números)"                                            |
| `email`          | `min(1)`, `email()`                                                 | "El correo electrónico es obligatorio" / "Ingresa un correo electrónico válido" (precedente `login.schema.ts:4-8`) |

`UpdateElectorFormData = z.infer<typeof updateElectorSchema>`.

---

## 5. Componente `ElectorFormModal`

- **Props:** `{ electorId: string; open: boolean; onOpenChange: (open) => void; onSuccess: () => void }`.
- **Precarga** con `useElector(electorId)`:
  - `isLoading` → cuerpo del modal con `Skeleton`/`SkeletonText` (`role="status"` + texto sr-only "Cargando votante…"), header "Editar votante" visible.
  - `error || !elector` → `Alert variant="error"` con helper local `electorFormErrorMessage(error)` (mismo mapeo `400/403/404` que `ElectorDetailView.tsx:8-19`) + botón "Reintentar" (`reload`).
  - `elector` → render del formulario.
- **Formulario**: componente interno (p. ej. `ElectorEditForm`) montado cuando el detalle está cargado, por lo que `defaultValues` se calcula una sola vez desde `elector`:

  ```
  { firstName, lastName, identification,
    studentCode: elector.studentCode,  // aunque se envía en el payload, no es editable
    programCode, email }
  ```

- `useForm` con `zodResolver(updateElectorSchema)`.
- `useAsyncAction(async (data) => { updateElector(elector.id, { firstName: data.firstName, lastName: data.lastName, identification: data.identification, studentCode: data.studentCode ?? elector.studentCode, programCode: data.programCode, email: data.email }) })`.
  - `onSuccess`: `onOpenChange(false)` + `notify.success('Votante actualizado correctamente')` + `onSuccess()`.
  - `onError`: `applyServerErrors(err, setError, FORM_FIELDS)`; si se setea `root.serverError` → `Alert variant="error"` al inicio del formulario (patrón `CandidateFormModal.tsx:367-369`).
- `FORM_FIELDS` (rutas RHF): `['firstName', 'lastName', 'identification', 'studentCode', 'programCode', 'email']` (incluso sin error posible, para simetría con el precedente).
- **Invalid submit**: enfocar el primer campo invariado con `document.getElementById(...).focus({ preventScroll: true })` (patrón `CandidateFormModal.tsx:202-212`).
- **Markup**: `<form id="elector-form" noValidate>` con `fieldset`/`legend` único, `grid gap-4 sm:grid-cols-2` (1 col en móvil):

  | Campo                    | Control                                                                                                    |
  | ------------------------ | ---------------------------------------------------------------------------------------------------------- |
  | Nombres                  | `Input` `autoComplete="given-name"`                                                                        |
  | Apellidos                | `Input` `autoComplete="family-name"`                                                                       |
  | Número de identificación | `Input` `inputMode="numeric"` `maxLength={30}`                                                             |
  | Código de estudiante     | `Input` **`disabled`** `inputMode="numeric"` `maxLength={9}` `register('studentCode', { disabled: true })` |
  | Código de programa       | `Input` `inputMode="numeric"` `maxLength={4}`                                                              |
  | Correo electrónico       | `Input type="email"` `inputMode="email"` `autoComplete="email"`                                            |

- **Modal**: `title="Editar votante"`, `description="Actualiza la información del votante."`, `size="xl"`. Footer: botón `Cancelar` (`variant="secondary"`, `disabled={isLoading}` → `onOpenChange(false)`) + botón `type="submit" form="elector-form"` `isLoading` `loadingText="Guardando…"` → "Guardar cambios".

> Montado condicionalmente desde `ElectorsTable` con `key={editingElector.id}` (garantiza remonte → nueva precarga por votante).

## 6. Flujo de datos

```
ElectorsTable (canManage + editingElector)
  |-- Pencil (solo canManage) -> setEditingElector(elector)
  `-- ElectorFormModal (electorId, open, onSuccess=reload)
         |-- useElector(electorId) -> getElector(id) -> GET /api/v1/electors/{id}
         |     precarga -> defaultValues (incluye identification)
         |-- submit -> updateElector(id, payload) -> PUT /api/v1/electors/{id}
         |     400/409 -> applyServerErrors -> errores por campo o Alert raíz
         |     401 -> interceptor (redirect); 403/404 -> ERROR_MESSAGES.elector*
         `-- éxito -> onOpenChange(false) + notify.success + reload()  (invalida lista)
```

## 7. UX / Accesibilidad / Responsive

- Modal ya provee: `aria-labelledby`/`aria-describedby`, `aria-modal`, focus trap, foco inicial al título, cierre por Esc/backdrop/botón X y restauración de foco al disparador (`modal.tsx`).
- `Input`/`Field` ya proveen: `<label htmlFor>`, `aria-invalid`, `aria-describedby` hacia `*-error` y mensaje de error con `role="alert"` junto al campo (`input.tsx`, `field.tsx`).
- Foco al primer campo inválido en submit fallido (WCAG 2.2 §20.8).
- Anti double-submit: `useAsyncAction` + botón submit en `isLoading`; "Cancelar" y la X del modal se deshabilitan indirectamente solo vía `disabled` de los botones del footer (no se bloquea Esc/backdrop — comportamientos ya estandarizados del `Modal`).
- Carga con `role="status"`; errores con `role="alert"`.
- Footer del modal ya apila en móvil (`modal.tsx:135`); grid 1 col (`sm:grid-cols-2`).
- Botón `Pencil` conserva `aria-label` ("Editar {nombre}") y Tooltip actualizado.
- Verificar checklist de 10 puntos de `DESIGN_SYSTEM.md` §20.15; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

## 8. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual (solo `ADMINISTRATOR` ve/habilita `Pencil`; `AUDITOR` no):

1. Precarga: abrir desde la tabla → modal con "Cargando votante…" (skeleton) y campos con los datos actuales (incluye `identification`; `studentCode` deshabilitado).
2. Editado y guardado: cambiar `firstName`/`email` → "Votante actualizado correctamente" + la tabla refleja el cambio (reload).
3. Validación frontend: `identification` con letras/puntos → error junto al campo; `programCode` ≠ 4 dígitos → error; `email` inválido → error; nombres vacíos → error. Foco al primer campo inválido.
4. Backend: 400/409 con campos (duplicado de `email`, `studentCode` o `identification`) → error junto al campo correspondiente; 409 sin campos → `Alert` raíz con mensaje de conflicto; 403/404 → mensajes `elector*`; 401 → redirect sin segundo toast.
5. Double-submit: botón "Guardando…" deshabilitado durante el PUT; sin llamadas duplicadas.
6. Cierre: Esc / clic fuera / X / Cancelar sin guardar → sin llamadas y sin cambios.
7. Precarga fallida: 404 (votante borrado entre fetch y apertura) → `Alert` con "El votante no fue encontrado." + "Reintentar".
8. Teclado/a11y: foco inicial en el diálogo, tabulación fluida por los campos (el deshabilitado se salta), foco restaurado al `Pencil` al cerrar; errores anunciados con `role="alert"`.
9. Responsive ~375px: grid de 1 columna, footer apilado, modal legible.
10. Regresión: "Ver detalle", Activar/Desactivar, importación y filtros de la lista intactos; `studentCode` no cambia tras editar otros campos.
