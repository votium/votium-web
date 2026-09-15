# Tarea 131 — Modal de crear/editar candidato

> Modal reutilizable (crear/editar) para candidatos en el portal de gestión.
> Se apoya en `Modal` + `useFocusTrap` (ya accesibles), patrón de formulario
> RHF + Zod de `LoginForm.tsx`, `useAsyncAction` (anti double-submit) y `notify` (sonner).

---

## 1. Decisiones confirmadas

| Tema          | Decisión                                                                                                                                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`      | **No** forma parte del modal. Los payloads POST/PATCH no lo incluyen; el estado se gestiona con la acción Activar/Inactivar de la tabla (tarea aparte, actualmente deshabilitada).                                          |
| `studentCode` | Obligatorio y editable solo en **creación**. En **edición** se muestra **deshabilitado** (valor informativo) y no se envía en el payload (el PATCH no lo acepta).                                                           |
| `programCode` | `Input` de texto libre requerido. No existe catálogo/endpoint de programas en el proyecto; no se inventa ninguno.                                                                                                           |
| Validaciones  | `studentCode`: exactamente 9 dígitos. `programCode`: exactamente 4 dígitos. `identificationNumber`: solo dígitos (sin letras ni puntos), longitud máxima razonable. Vigencia devuelta por el backend vía campos en 400/409. |
| Cierre modal  | Según `Modal` existente: Esc, clic en backdrop, botón de cierre. Focus trap, `aria-modal`, restauración de foco ya implementados.                                                                                           |
| Carga         | `useAsyncAction` previene doble envío; `Button isLoading`/`loadingText`.                                                                                                                                                    |
| Toast         | `notify.success` tras crear/editar. Errores: mapeo a campos (400/409) o `Alert` raíz.                                                                                                                                       |

## 2. Archivos

### Nuevos

| Archivo                                                    | Responsabilidad                                                                                                                                                        |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/schemas/candidate-form.schema.ts`  | Zod: variante create (con `studentCode`) y edit (sin él); mensajes en español.                                                                                         |
| `src/modules/candidates/schemas/index.ts`                  | Barrel de schemas.                                                                                                                                                     |
| `src/modules/candidates/components/CandidateFormModal.tsx` | Modal reutilizable: props `open`, `onOpenChange`, `mode: 'create' \| 'edit'`, `candidate?`, `onSuccess`. Formulario RHF + Zod, errores servidor, submit create/update. |

### Modificados

| Archivo                                                 | Cambio                                                                                                                                                                                                                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/types/candidate.dto.ts`         | Añadir `CreateCandidatePayload` (`firstName`, `lastName`, `studentCode`, `programCode`, `identificationNumber`) y `UpdateCandidatePayload` (sin `studentCode`).                                                                                                |
| `src/modules/candidates/types/index.ts`                 | Exportar los nuevos payloads.                                                                                                                                                                                                                                  |
| `src/modules/candidates/services/candidate.service.ts`  | Añadir `createCandidate(payload)` → `apiClient.post(candidates.root, ...)` y `updateCandidate(id, payload)` → `apiClient.patch(\`${candidates.root}/${id}\`, ...)`. Retornan `void` (éxito = resolución).                                                      |
| `src/modules/candidates/services/index.ts`              | Exportar `createCandidate` y `updateCandidate`.                                                                                                                                                                                                                |
| `src/modules/candidates/components/index.ts`            | Exportar `CandidateFormModal`.                                                                                                                                                                                                                                 |
| `src/modules/candidates/index.ts`                       | Exportar `CandidateFormModal`, schemas y servicios nuevos.                                                                                                                                                                                                     |
| `src/modules/candidates/components/CandidatesTable.tsx` | Alojar el estado del modal (`open`, `mode`, `candidate?`); conectar botón "Crear candidato" (`CandidatesTable.tsx:168`) y acción "Editar" de fila (actualmente deshabilitada, `CandidatesTable.tsx:42-51`); cerrar + `notify.success` + `reload()` al guardar. |
| `src/shared/config/constants.ts`                        | Añadir `ERROR_MESSAGES.conflict` ("Ya existe un registro con ese código de estudiante o número de identificación.").                                                                                                                                           |
| `src/shared/lib/api/normalize.ts`                       | En `genericMessageForStatus`, caso `409` → `ERROR_MESSAGES.conflict` (el 409 hoy cae en "unexpected").                                                                                                                                                         |

## 3. Esquema y validación

- `firstName` / `lastName`: requeridos, `trim`, máx. 100 caracteres.
- `studentCode` (solo create): `^\\d{9}$`.
- `programCode`: `^\\d{4}$`.
- `identificationNumber`: `^\\d+$` (solo dígitos), `maxLength` 30.
- Errores en español, cerca del campo (`DESIGN_SYSTEM.md` §11.1).
- API expone dos variantes (o una factory `candidateFormSchema(mode)`); el submit en modo edit descarta `studentCode` antes de armar `UpdateCandidatePayload`.

## 4. Comportamiento del formulario

1. `useForm` con `zodResolver` + `defaultValues` derivados de `candidate` (edit) o vacíos (create).
2. Submit → `useAsyncAction` con `onError: (err) => applyServerErrors(err, setError, FORM_FIELDS)` (patrón `LoginForm.tsx:31-43`).
3. `FORM_FIELDS = ['firstName', 'lastName', 'studentCode', 'programCode', 'identificationNumber']`; si `setError('root.serverError', ...)` hay `Alert variant="error"` al inicio del formulario.
4. On invalid: enfocar el primer campo con error (`document.getElementById(...).focus({ preventScroll: true })`).
5. `studentCode` en edit: `Input disabled` (fuera del payload; RHF no lo incluye al estar deshabilitado).
6. Éxito: `onOpenChange(false)` + `notify.success` + `onSuccess()` (el padre llama `reload()`).
7. Título/descripción del modal según modo: "Crear candidato" / "Editar candidato".
8. Debe montarse condicionalmente (renderizar solo cuando `open`) para reiniciar el formulario por remonte; en tablas se puede añadir `key={candidate?.id ?? 'create'}`.

## 5. Flujo de datos

```
CandidatesTable (estado modal + useCandidates.reload)
  └── CandidateFormModal (mode='create' | mode='edit', candidate?)
        ├── candidate.service.createCandidate(payload)  → POST /api/v1/candidates
        ├── candidate.service.updateCandidate(id, payload) → PATCH /api/v1/candidates/{id}
        ├── 400/409 → applyServerErrors → errores por campo o Alert raíz
        └── éxito → onOpenChange(false) + notify.success + reload()
```

Manejo de códigos: 401 → interceptor existente; 403 → mensaje de `normalize` (botones ocultos por role); 404 (PATCH) → mensaje `notFound`; 409 → mensaje de conflicto + campos si el backend los envía.

## 6. UX / Accesibilidad

- Botones del footer en `Modal` (ya apilados en móvil y `sm:flex-row`).
- Grid de 2 columnas en `sm` para los campos, 1 columna en móvil.
- Loading del botón de guardar durante el submit (anti double-submit).
- Foco inicial, trap, Esc/backdrop y restauración de foco ya los provee `Modal`.
- Roles `ADMINISTRATOR` único visor de los botones crear/editar (gate existente `canManage`).

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- Crear (payload correcto, sin `status`), editar (sin `studentCode` en payload, campo deshabilitado).
- Validación frontend (9 u 8 dígitos en código, 4 u otros en programa, letras/puntos en identificación).
- Backend: 400 por campos → error junto al campo; 401 → redirect; 403 → mensaje; 404 en edición; 409 duplicados → mensaje de conflicto/campo.
- Double-submit: botón deshabilitado mientras carga; cierre del modal solo tras éxito/fallo.
- Toast de éxito y refresco automático de la tabla.
- Esc / clic fuera / botón cerrar; `aria-labelledby`, `aria-modal`, trap de foco; responsive.
