# Tarea 162 — Extender el formulario de candidato con los campos del acompañante

> Extiende `CandidateFormModal` (creado en la Tarea 131) con el bloque "Acompañante"
> de 5 campos, manteniendo el patrón RHF + Zod, el agrupado visual accesible y el
> flujo de errores/ foco existente. No introduce librerías nuevas.

---

## 1. Decisiones confirmadas

| Tema                     | Decisión                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Estructura del payload   | Propiedades **planas en la raíz** de POST / PUT: `companionFirstName`, `companionLastName`, `companionStudentCode`, `companionProgramCode`, `companionIdentification`. En el formulario el bloque se agrupa en un objeto anidado `companion` y se aplana al armar el payload.                                                                                      |
| Naming identificación    | La clave del payload es `companionIdentification` (no `companionIdentificationNumber`). Dentro del objeto `companion` del form se usa `identification` y el aplano mapea explícitamente a `companionIdentification`.                                                                                                                                               |
| Campos en edición        | Los 5 campos del acompañante son **editables y obligatorios también en edición**, incluido `companionStudentCode` (se envía en el PUT). No cambia el comportamiento del `studentCode` del candidato: sigue deshabilitado y excluido del PUT.                                                                                                                       |
| Validaciones (alineadas) | `companionFirstName`/`companionLastName`: requeridos, `trim`, máx. 100. `companionStudentCode`: `^\d{9}$`. `companionProgramCode`: `^\d{4}$`. `companionIdentification`: `^\d+$`, máx. 30. Mensajes en español junto al campo (DESIGN_SYSTEM §11.1).                                                                                                               |
| Método HTTP (edición)    | Cambiar a **PUT** `PUT /api/v1/candidates/{id}`: `updateCandidate` pasa de `apiClient.patch` a `apiClient.put` (`candidate.service.ts:55`). El payload de edición es el de creación **menos** el `studentCode` del candidato (incluye los 5 campos del acompañante y `companionStudentCode`).                                                                      |
| Formatos (validación)    | Se mantienen las reglas actuales de dígitos para candidato y acompañante: `studentCode`/`companionStudentCode` `^\d{9}$`, `programCode`/`companionProgramCode` `^\d{4}$`, `identificationNumber`/`companionIdentification` `^\d+$` (máx. 30). Los valores del payload de ejemplo (`"CAND-1234"`, `"ID-12345678"`) son ilustrativos y **no** cambian la validación. |
| Alcance                  | Solo el formulario (crear/editar). No se añaden columnas del acompañante a la tabla, ni filtros, ni página de detalle (fuera de alcance). La tabla renderiza menos campos de los que el dominio contendrá; es correcto.                                                                                                                                            |
| Separación visual        | `<fieldset>` + `<legend>` nativos (mismo patrón que `RadioGroup.tsx:40-47`) con divisor estructural y encabezado de sección diferenciado. No se crea componente compartido nuevo (único consumidor actual; DESIGN_SYSTEM §22 regla 2).                                                                                                                             |

---

## 2. Archivos

### Nuevos

Ninguno. La separación visual se resuelve con `fieldset`/`legend` inline en el modal existente.

### Modificados

| Archivo                                                                     | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/types/candidate.dto.ts`                             | Añadir a `CandidateDTO` los 5 campos planos del acompañante (para precarga en edición). Añadir las 5 propiedades planas a `CreateCandidatePayload` y a `UpdateCandidatePayload` (en edición se envía todo, incluida `companionStudentCode`).                                                                                                                                                                                                             |
| `src/modules/candidates/types/candidate.types.ts`                           | Añadir los 5 campos planos (`companionFirstName`, … `companionIdentification`) a la interfaz de dominio `Candidate` (mismas claves que el DTO).                                                                                                                                                                                                                                                                                                          |
| `src/modules/candidates/schemas/candidate-form.schema.ts`                   | Definir `companionFields` compartido (objeto de Zod) con las 5 reglas del acompañante. Extender `CandidateFormData` con `companion: CandidateCompanionFormData` (`firstName`, `lastName`, `studentCode`, `programCode`, `identification`). Incorporar el objeto `companion` (obligatorio) tanto en `createCandidateSchema` como en `updateCandidateSchema`, conservando `studentCode` solo en create. No cambia la firma de `candidateFormSchema(mode)`. |
| `src/modules/candidates/schemas/index.ts`                                   | Exportar el nuevo tipo `CandidateCompanionFormData`.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/modules/candidates/components/CandidateFormModal.tsx`                  | Añadir el bloque visual del acompañante (`<fieldset>`/`<legend>` + divisor), los 5 `Input`, precarga en edición (`defaultValues` anidando `companion` desde el candidato plano), aplano del payload en create/update, listado de rutas/campos para `applyServerErrors` y foco al primer campo inválido incluyendo los del acompañante, `size="xl"` en el `Modal`. Detalle en §3–§6.                                                                      |
| `src/shared/utils/apply-server-errors.ts`                                   | Añadir parámetro opcional `fieldMap?: Partial<Record<string, Path<T>>>` (compatible con los consumidores actuales `LoginForm.tsx` y este modal): para cada nombre de campo del server, `setError(fieldMap?.[name] ?? name)`. Backward compatible: sin pasar `fieldMap` el comportamiento es idéntico.                                                                                                                                                    |
| `src/modules/candidates/types/index.ts` y `src/modules/candidates/index.ts` | Sin cambios estructurales (los campos son miembros de interfaces ya exportadas). Verificar que `CandidateCompanionFormData` se re-exporte desde `schemas` y se exponga en el barrel del módulo si el modal lo importa vía barrel.                                                                                                                                                                                                                        |
| `src/modules/candidates/mappers/candidate.mapper.ts`                        | **Sin cambios**: `toDomain` propaga los strings nuevos automáticamente (spread, `candidate.mapper.ts:6-9`); DTO y dominio siguen planos y con las mismas claves.                                                                                                                                                                                                                                                                                         |
| `src/modules/candidates/services/candidate.service.ts`                      | `updateCandidate(id, payload)` cambia de `apiClient.patch(...)` a `apiClient.put(...)`. `createCandidate` (POST) sin cambios. Los payloads tipados fluyen igual por `apiClient`. El DTO de respuesta (GET) ya incluirá los campos nuevos.                                                                                                                                                                                                                |
| `src/shared/config/constants.ts`                                            | Sin cambios: se reutilizan `NAME_MAX_LENGTH` / `IDENTIFICATION_NUMBER_MAX_LENGTH` y no se precisa ninguna constante nueva.                                                                                                                                                                                                                                                                                                                               |

---

## 3. Esquema y validación (Zod)

- Objeto compartido `companionFields` con:
  - `firstName` / `lastName`: `string().trim().min(1,…).max(NAME_MAX_LENGTH,…)`.
  - `studentCode`: `codeField(/^\d{9}$/, …)`.
  - `programCode`: `codeField(/^\d{4}$/, …)`.
  - `identification`: `string().regex(/^\d+$/, …).max(IDENTIFICATION_NUMBER_MAX_LENGTH, …)`.
- `createCandidateSchema` y `updateCandidateSchema` incluyen `companion: z.object(companionFields)` sin `.optional()` (obligatorio en ambos modos).
- `CandidateFormData` conserva los campos actuales y añade `companion: CandidateCompanionFormData`. `companionFields` se reutiliza tal cual en create y update porque las reglas del acompañante no dependen del modo.

## 4. Comportamiento del formulario (`CandidateFormModal`)

1. **Precarga (edición):** `defaultValues` arma `companion` desde el candidato plano:
   `companion: { firstName: candidate.companionFirstName, lastName: …, studentCode: …, programCode: …, identification: candidate.companionIdentification }`.
   En creación, `companion` vacío (5 strings `''`).
2. **Payload (create):** objeto plano con los campos actuales + aplano explícito
   `companionFirstName: data.companion.firstName`, `companionLastName: …`,
   `companionStudentCode: …, companionProgramCode: …, companionIdentification: data.companion.identification`.
3. **Payload (edit):** campos actuales (sin `studentCode`) + los 5 planos del acompañante.
4. **Errores servidor (400/409):** `applyServerErrors` recibe `fieldMap`
   `{ companionFirstName: 'companion.firstName', …, companionIdentification: 'companion.identification' }`
   para traducir nombres planos del backend a rutas RHF anidadas. `formFields` pasa a ser la lista de **rutas RHF** (`'firstName', …, 'companion.firstName', …`), con el `studentCode` excluido solo en modo edit.
5. **Foco al primer inválido:** sustituir la búsqueda por `formFields` por una lista ordenada de pares `{ path, id }` en el mismo orden visual (candidato → acompañante); buscar el primer `path` con error en `validationErrors` (con lookup anidado) y enfocar `document.getElementById(id)` con `{ preventScroll: true }`. Los `id` de los inputs del acompañante son sus claves planas (`companionFirstName`, …, `companionIdentification`).
6. Montaje condicional `{modalOpen && …}` y `key` por candidato: sin cambios (reinicio del form ya resuelto en Tarea 131).

## 5. UI / separación visual

- Modal `size="lg"` → `size="xl"` (los 10 campos no caben cómodos en `sm:max-w-[32rem]`). El `overflow-y-auto` del cuerpo ya cubre pantallas pequeñas y el modal sigue siendo ancho completo en móvil (footer apilado ya contemplado).
- Estructura del formulario:
  1. `<fieldset>` sección "Candidato": `<legend>` con estilo de encabezado de sección (p. ej. `text-base font-semibold text-neutral-900`), grid `gap-4 sm:grid-cols-2` con los 5 campos actuales (idéntico al estado actual).
  2. Divisor estructural (`border-t border-neutral-200`) o separación por spacing antes del segundo bloque.
  3. `<fieldset>` sección "Acompañante": `<legend>` diferenciado (mismo estilo), grid de 2 columnas en `sm` y 1 en móvil con los 5 inputs nuevos:
     - `companionFirstName` — "Nombres del acompañante", `required`, `autoComplete="given-name"`.
     - `companionLastName` — "Apellidos del acompañante", `required`, `autoComplete="family-name"`.
     - `companionStudentCode` — "Código de estudiante del acompañante", `required`, `inputMode="numeric"`, `maxLength={9}`.
     - `companionProgramCode` — "Código de programa del acompañante", `required`, `inputMode="numeric"`, `maxLength={4}`.
     - `companionIdentification` — "Número de identificación del acompañante", `required`, `inputMode="numeric"`, `maxLength={IDENTIFICATION_NUMBER_MAX_LENGTH}`.
- Cada `Input` conecta `error={errors.companion?.<campo>?.message}` y `{...register('companion.<campo>')}`. Los mensajes de error ya salen junto al campo con `role="alert"` y `aria-describedby` (lo provee `Field`/`Input`).
- `legend` nativo da el `aria-labelledby` del grupo; no se añade ARIA redundante (DESIGN_SYSTEM §20.9).
- Orden de tabulación: DOM order → 5 campos del candidato, luego 5 del acompañante (sin saltos).

## 6. Flujo de datos

```
CandidatesTable (estado modal; sin cambios: open/mode/editingCandidate)
  └── CandidateFormModal (mode, candidate?)
        ├── defaultValues: candidate → companion (anidado)   [precarga edición]
        ├── create: payload plano (campos actuales + companion* aplanados) → POST /api/v1/candidates
        ├── edit:   payload plano (sin studentCode del candidato + companion* aplanados) → PUT /api/v1/candidates/{id}
        ├── 400/409 → applyServerErrors(+fieldMap) → error junto a cada campo o Alert raíz
        └── éxito → onOpenChange(false) + notify.success + onSuccess() (reload)
```

- GET /candidates devolverá el acompañante (campos planos) para poder precargar la edición; `CandidateDTO`/`Candidate`/mapper lo propagan. 401 → interceptor; 403/404/409 → `normalize` (sin cambios).

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- Crear con todos los campos (candidato + acompañante): payload plano correcto (`companionIdentification`, no `companionIdentificationNumber`).
- Editar: `companionStudentCode` editable y presente en el PUT; `studentCode` del candidato sigue deshabilitado y ausente del PUT.
- Validación frontend por campo del acompañante (9 dígitos código, 4 programa, dígitos identificación, máx. 100 nombres).
- Backend 400 con `companion…` → error junto al input correspondiente; 401/403/404/409 sin regresiones.
- Primer campo inválido recibe foco (incluye los 5 del acompañante, en orden de aparición).
- Doble submit bloqueado (`useAsyncAction`); cierre solo tras éxito/fallo.
- Accesibilidad: `<legend>` en ambos fieldsets, labels asociados, errores `role="alert"`, foco visible, orden de tabulación candidato→acompañante.
- Responsive: 1 columna en móvil y 2 en `sm` en ambas secciones; modal desplazable en pantallas reducidas; footer apilado.
