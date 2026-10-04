# Tarea 176 — Incorporar información de contacto de candidatos (email y phone)

> Añade `email` y `phone` al módulo de candidatos de `votium-web`: formularios de creación
> y edición, payload de `POST /api/v1/candidates` y `PUT /api/v1/candidates/{id}`, columna
> de contacto en el listado y sección dedicada en la vista de detalle. Reutiliza el patrón
> RHF + Zod, `applyServerErrors`, `DataTable`, `DetailField` y `notify` ya presentes.
> No introduce librerías, componentes nuevos en `shared/` ni iconicografía nueva.

---

## 1. Decisiones confirmadas

| Tema                       | Decisión                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campos                     | `email` y `phone`, nombres de clave idénticos en DTO, payload, schema y ruta RHF. Sin campo `contacto` anidado: van planos en la raíz, igual que los `companion*` (`plans/tarea-162-extender-candidato-acompanante.md:13`).                                                                                                                          |
| Obligatoriedad             | **Ambos obligatorios** en creación y en edición (respuesta a la tarea). `required` en los dos `Input`, `.min(1, …)` en Zod y presencia siempre en `CreateCandidatePayload` y `UpdateCandidatePayload`.                                                                                                                                               |
| Formato de `email`         | `z.string().trim().min(1, 'El correo electrónico es obligatorio').email('Ingresa un correo electrónico válido')`, copiado del precedente `src/modules/electors/schemas/elector-form.schema.ts:46-49`. No se importa desde `electors` (los módulos no se importan entre sí, `docs/ARCHITECTURE.md` §Modules).                                         |
| Formato de `phone`         | Colombia estricto: `/^3\d{9}$/` — 10 dígitos que empiezan en `3`, **sin** prefijo `+57`. `inputMode="numeric"`, `maxLength={PHONE_LENGTH}` (`PHONE_LENGTH = 10`), `autoComplete="tel"`, placeholder `3001234567`.                                                                                                                                    |
| Unicidad de `email`        | El backend puede devolver **409**. Clave nueva y específica `ERROR_MESSAGES.candidateEmailAlreadyRegistered` en `src/shared/config/constants.ts` (precedente: `userEmailAlreadyRegistered`, `constants.ts:134`; el grupo de candidatos ya está en orden alfabético, `constants.ts:119-125`). No se altera ninguna clave existente.                   |
| Nulabilidad                | `CandidateDTO.email` / `.phone` como `string \| null` (el DTO refleja la API; precedente `companionFirstName`, `candidate.dto.ts:10`). El dominio `Candidate` los mantiene `string` y el mapper normaliza `?? ''` (precedente `candidate.mapper.ts:18-22`). Así el formulario de edición no se rompe con filas legacy created antes de la migración. |
| Payload de escritura       | Siempre `string` en `CreateCandidatePayload` y `UpdateCandidatePayload`, nunca `string \| null`: lo construye el formulario tras validar. Los payloads ya no tienen campos opcionales salvo `studentCode` (excluido del PUT).                                                                                                                        |
| Ubicación en el formulario | Tercer `<fieldset>`/`<legend>` "Contacto", entre "Candidato" y "Acompañante", con grid `gap-4 sm:grid-cols-2`. Réplica del bloque "Acompañante" (`CandidateFormModal.tsx:309-365`) y coherente con la sección dedicada del detalle. Sin componente nuevo (DESIGN_SYSTEM §22, pregunta 2 del checklist).                                              |
| Listado                    | **Una sola columna "Contacto"** que apila email y teléfono, no dos columnas. La tabla pasa de 6 a 7 columnas y el `DataTable` no tiene `hideBelow` (`plans/data-table-implementation.md:130-132`): en `< sm` cada columna añade un par `dt/dd` a la tarjeta, así que agrupar minimiza el impacto en móvil.                                           |
| Detalle                    | Sección dedicada `<h3>Contacto</h3>` + `<dl>` propio, con separador `border-t`, situada entre el bloque principal y el de "Acompañante". El placeholder `—` para valores vacíos lo aporta `DetailField` (`CandidateDetailCard.tsx:22`).                                                                                                              |
| Filtros y búsqueda         | **Fuera de alcance**: no se añade filtro por email ni por teléfono a `CandidateFilters` / `CandidateQueryParams` ni a `getCandidates` (`candidate.service.ts:24-32`). No está en el alcance de la tarea.                                                                                                                                             |
| Reglas de negocio          | No se inventa normalización de teléfono (no se quitan dígitos ni se reformatea): lo que el usuario teclee bajo `/^3\d{9}$/` es lo que se envía.                                                                                                                                                                                                      |

## 2. Contrato backend asumido

No verificable desde este repositorio (el backend es `votium-api`, fuera del workspace). **Antes de implementar, contrastar contra el backend** y ajustar solo los puntos marcados si difieren:

| Aspecto                                                  | Supuesto                                      | Si difiere                                                                                                                                                     |
| -------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`/`PUT` reciben `email` y `phone` planos en la raíz | Sí, obligatorios                              | Si el backend losIgnora, el frontend sigue funcionando (solo falla la persistencia)                                                                            |
| Nombres de campo en la respuesta de `GET`                | `email`, `phone` (los mismos del payload)     | Renombrar en `CandidateDTO` y en el mapper                                                                                                                     |
| `GET` devuelve `null` en filas legacy                    | Sí                                            | Si devuelve `''`, el `?? ''` del mapper es no-op: sin cambios                                                                                                  |
| 409 por email duplicado                                  | Campo `email` en `err.fields` o mensaje raíz  | Si el backend devuelve otro nombre de campo, añadir la entrada correspondiente en `COMPANION_SERVER_FIELD_MAP`… **no**: en `CONTACT_SERVER_FIELD_MAP` (§4.1.4) |
| Longitud máxima del email                                | Sin límite en frontend (igual que `electors`) | Si el backend impone `max`, añadir `EMAIL_MAX_LENGTH` al schema y `maxLength` al `Input`                                                                       |

## 3. Archivos

### Nuevos

Ninguno.

### Modificados

| Archivo                                                     | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/types/candidate.dto.ts`             | `CandidateDTO`: añadir `email: string \| null` y `phone: string \| null` (junto a `identificationNumber`, antes de los `companion*`). `CreateCandidatePayload`: añadir `email: string`, `phone: string`. `UpdateCandidatePayload`: idénticas dos propiedades.                                                                                                                                                                   |
| `src/modules/candidates/types/candidate.types.ts`           | `Candidate`: añadir `email: string` y `phone: string`. `CandidateDetail` las hereda; no hay que tocarlo.                                                                                                                                                                                                                                                                                                                        |
| `src/modules/candidates/mappers/candidate.mapper.ts`        | En `toDomain`, añadir `email: dto.email ?? ''` y `phone: dto.phone ?? ''` **después** del spread `...dto` (`candidate.mapper.ts:17`), junto a los `?? ''` de `companion*`. `toDetailDomain` reutiliza `toDomain`: sin cambios.                                                                                                                                                                                                  |
| `src/modules/candidates/schemas/candidate-form.schema.ts`   | Nueva constante exportada `PHONE_LENGTH = 10` junto a `NAME_MAX_LENGTH` / `IDENTIFICATION_NUMBER_MAX_LENGTH` (líneas 4-6). Añadir `email` y `phone` al objeto `candidateBaseFields` (líneas 12-43) para que los hereden `createCandidateSchema` y `updateCandidateSchema`. Añadir `email: string` y `phone: string` a la interfaz `CandidateFormData` (líneas 105-112). Sin cambios en la firma de `candidateFormSchema(mode)`. |
| `src/modules/candidates/schemas/index.ts`                   | Re-exportar `PHONE_LENGTH` (orden alfabético, `plans/tarea-176-actualizar-api-componentes-usuarios.md:62`).                                                                                                                                                                                                                                                                                                                     |
| `src/modules/candidates/components/CandidateFormModal.tsx`  | Tercer fieldset "Contacto", 2 `Input`, precarga en `defaultValues`, `email`/`phone` en ambos payloads, rutas en `CANDIDATE_CREATE_FIELDS` / `CANDIDATE_EDIT_FIELDS`, manejo del 409. Detalle en §4.1.                                                                                                                                                                                                                           |
| `src/modules/candidates/components/CandidatesTable.tsx`     | Nueva columna `Contacto` entre "Número de identificación" y "Estado" (`CandidatesTable.tsx:158-167`), con `cell` propio.                                                                                                                                                                                                                                                                                                        |
| `src/modules/candidates/components/CandidateDetailCard.tsx` | Nueva sección "Contacto" (`<h3>` + `<dl>`) entre el bloque principal (línea 80) y el de "Acompañante".                                                                                                                                                                                                                                                                                                                          |
| `src/modules/candidates/components/CandidateDetailView.tsx` | Tercer grupo de esqueletos para la sección de contacto en el estado de carga (líneas 26-41).                                                                                                                                                                                                                                                                                                                                    |
| `src/shared/config/constants.ts`                            | Añadir `candidateEmailAlreadyRegistered: 'El correo electrónico ya está registrado.'` en el grupo de candidatos, entre `candidateAlreadyActive` y `candidateInActiveElection` (líneas 119-125), respetando el orden alfabético del grupo.                                                                                                                                                                                       |

### Sin cambios (verificado)

| Archivo                                                                                                                                    | Motivo                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/services/candidate.service.ts`                                                                                     | `createCandidate` (POST, línea 48) y `updateCandidate` (PUT, línea 54) ya envían el payload tipado tal cual; `getCandidate` (línea 75) ya mapea la respuesta. Solo cambian los tipos.                                                        |
| `src/modules/candidates/components/index.ts`, `types/index.ts`, `services/index.ts`, `mappers/index.ts`, `src/modules/candidates/index.ts` | Los campos son miembros de interfaces/tipos ya exportados; no hay tipos nuevos que re-exportar. `PHONE_LENGTH` se importa desde `../schemas` directamente, igual que `IDENTIFICATION_NUMBER_MAX_LENGTH` hoy (`CandidateFormModal.tsx:8-12`). |
| `src/shared/components/ui/input.tsx`, `field.tsx`                                                                                          | Ya aportan `aria-invalid`, `aria-describedby`, `aria-required` (`input.tsx:64-66`), `role="alert"` en el mensaje de error (`field.tsx:57-65`) y el asterisco de `required` (`field.tsx:43-48`). No se añade nada.                            |
| `src/shared/components/ui/data-table.tsx`                                                                                                  | La columna usa la API existente (`id`, `header`, `cell`). No se implementa `hideBelow` (diferido por decisión de producto, `plans/data-table-implementation.md:130-132`).                                                                    |
| `src/shared/utils/apply-server-errors.ts`                                                                                                  | Sigue resolviendo los campos planos `email` / `phone` sin `fieldMap`: el nombre de la clave del backend coincide con la ruta RHF.                                                                                                            |
| `src/shared/utils/map-validation-errors.ts`, `normalize.ts`, `src/shared/lib/api/*`                                                        | Sin cambios: el 409 no necesita código de normalización nuevo.                                                                                                                                                                               |
| `src/modules/candidates/hooks/useCandidates.ts`, `useCandidate.ts`                                                                         | No hay filtros nuevos; la recarga ya se dispara por `onSuccess` → `reload`.                                                                                                                                                                  |
| `src/pages/management/CandidatesPage.tsx`, `CandidateShowPage.tsx`                                                                         | No hay estructura ni copy nuevo: la información vive en los componentes del módulo.                                                                                                                                                          |

## 4. Esquema y validación (Zod)

`candidate-form.schema.ts`: los dos campos entran en `candidateBaseFields` (compartido por create y update) porque las reglas no dependen del modo.

| Campo   | Regla                                        | Mensaje de error                                                                            |
| ------- | -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `email` | `z.string().trim().min(1).email()`           | `El correo electrónico es obligatorio` / `Ingresa un correo electrónico válido`             |
| `phone` | `z.string().trim().min(1).regex(/^3\d{9}$/)` | `El teléfono es obligatorio` / `El teléfono debe tener 10 dígitos y empezar en 3 (celular)` |

- `PHONE_LENGTH = 10` se exporta junto a las otras constantes y alimenta el `maxLength` del `Input` (precedente `IDENTIFICATION_NUMBER_MAX_LENGTH`, `CandidateFormModal.tsx:303,361`).
- `email` no lleva `maxLength`: replica el precedente de `electors` y `users` (`user-form.schema.ts:36-40`), que no imponen longitud. Se añade si el backend declara un máximo (§2).
- `CandidateFormData` pasa a `{ firstName, lastName, studentCode?, programCode, identificationNumber, email, phone, companion }`. `CreateCandidateFormData` y `UpdateCandidateFormData` se derivan (`z.infer`) y no se tocan.

## 5. Comportamiento por componente

### 5.1 `CandidateFormModal`

**5.1.1 Precarga (`defaultValues`)**

- Edición: `email: candidate.email`, `phone: candidate.phone` (ya normalizados a `string` por el mapper; nunca `null`, nunca `undefined`).
- Creación: `email: ''`, `phone: ''`.
- El objeto `defaultValues` está memoizado por `[candidate]` (`CandidateFormModal.tsx:143`): sin cambios en el memo.

**5.1.2 Campos**

Nuevo bloque, idéntico en estructura al de "Acompañante" (`CandidateFormModal.tsx:311-365`), insertado **antes** de ese fieldset y precedido de su propio separador `<div aria-hidden="true" className="border-t border-neutral-200" />`:

| `id`    | Label                | Placeholder          | Atributos                                                                                         | Origen                           |
| ------- | -------------------- | -------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------- |
| `email` | `Correo electrónico` | `correo@ejemplo.com` | `type="email"`, `inputMode="email"`, `autoComplete="email"`, `required`                           | `ElectorFormModal.tsx:272-281`   |
| `phone` | `Teléfono`           | `3001234567`         | `type="tel"`, `inputMode="numeric"`, `autoComplete="tel"`, `required`, `maxLength={PHONE_LENGTH}` | `CandidateFormModal.tsx:275-285` |

Ambos dentro de `<div className="grid gap-4 sm:grid-cols-2">`, con `error={errors.email?.message}` / `error={errors.phone?.message}` y `{...register('email')}` / `{...register('phone')}`.

Orden de tabulación resultante: candidato (5) → contacto (2) → acompañante (5), sin saltos.

**5.1.3 Payload**

- `CreateCandidatePayload`: añadir `email: data.email`, `phone: data.phone` (antes del spread `...companion`, líneas 160-167).
- `UpdateCandidatePayload`: idénticas dos líneas (líneas 172-178). Se mantienen las reglas actuales: sin `studentCode` del candidato, con los 5 campos del acompañante.
- No se toca `flattenCompanion` (`CandidateFormModal.tsx:59-76`): el contacto no se aplana porque sus claves ya coinciden.

**5.1.4 Rutas, foco y errores de servidor**

- `CANDIDATE_CREATE_FIELDS` y `CANDIDATE_EDIT_FIELDS` (líneas 26-39) reciben `{ path: 'email', id: 'email' }` y `{ path: 'phone', id: 'phone' }` en ambos. Los `id` coinciden con la clave del payload, así que `applyServerErrors` los coloca inline sin `fieldMap`; **`COMPANION_SERVER_FIELD_MAP` no se toca**.
- El foco al primer inválido (`hasErrorAtPath` + `document.getElementById(id).focus({ preventScroll: true })`, líneas 78-89 y 202-212) ya funciona con estas rutas: basta con el orden en el array.
- `onError` (líneas 191-198) se amplía con el 409, en este orden:
  1. `applyServerErrors(...)` sin cambios (coloca inline lo que venga en `err.fields`, incluido `email`).
  2. Si `err.status === 409` y `mapApiValidationErrors(err).fields.email` **no** existe, `setError('root.serverError', { type: 'server', message: ERROR_MESSAGES.candidateEmailAlreadyRegistered })`, sobrescribiendo el mensaje raíz genérico que haya dejado el paso 1.
     Requiere importar `mapApiValidationErrors` de `@/shared/utils/map-validation-errors` y `ERROR_MESSAGES` de `@/shared/config/constants`.
- Los errores de validación del formulario **no** van a toast: se muestran inline vía `Field`/`Input` o en el `Alert` raíz ya presente (líneas 367-369).

### 5.2 `CandidatesTable` — columna «Contacto»

- Nueva columna entre `identificationNumber` y `status` (`CandidatesTable.tsx:158-167`): `id: 'contacto'`, `header: 'Contacto'`, `align: 'start'`, con `cell` propio que apila ambos valores en un `div` de columna: email en `font-medium text-neutral-900` y teléfono en `text-neutral-600 tabular-nums`. Si alguno viene vacío, ese renglón muestra `—`. `numeric` **no** se activa en la columna (activarlo forzaría `align: 'end'`, `data-table.tsx:98-99`).
- El `cell` es obligatorio: sin él el `DataTable` haría `String(row['contacto'])` y pintaría `undefined` (`data-table.tsx:111-114`).
- La tabla queda en 7 columnas; `Acciones` sigue siendo la última con `align: 'end'` (líneas 168-180). Sin cambios en `RowActions`, `filtersDefinition`, `empty` ni el `DataTable`.
- En `< sm` el `DataTable` transforma la tabla en tarjetas y renderiza cada columna como un par `dt`/`dd` (`data-table.tsx:451-510`): la columna "Contacto" aporta un único par con los dos datos apilados.

### 5.3 `CandidateDetailCard` — sección «Contacto»

- Nuevo bloque entre el `<dl>` principal (líneas 52-78) y el bloque "Acompañante" (líneas 80-109), con la misma anatomía:
  - `<div className="mt-6 border-t border-neutral-200 pt-5">`
  - `<h3 className="text-base font-semibold text-neutral-900">Contacto</h3>`
  - `<dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">` con dos `DetailField`: `label="Correo electrónico"` y `label="Teléfono"` con `numeric`.
- `DetailField` (líneas 12-26) no se modifica: ya renderiza `—` cuando el valor está vacío.
- El email se muestra como texto plano. **No** se añade enlace `mailto:` ni `tel:` (no hay precedente en ninguna `*DetailCard` del proyecto; introduce un patrón visual y de foco nuevo).
- La numeración de encabezados se mantiene: `h2` de la tarjeta → `h3` "Contacto" → `h3` "Acompañante", sin saltos de nivel.

### 5.4 `CandidateDetailView` — estado de carga

- En el `role="status"` de carga (líneas 26-41) añadir un tercer grupo de esqueletos con la misma forma del bloque de contacto: `Skeleton variant="text" height={16} width="30%"` + un `grid sm:grid-cols-2` con `2` `SkeletonText`. El número de `SkeletonText` del bloque principal (6) y del de acompañante (4) no cambia.
- Los estados de error y de reintento (líneas 50-63) no cambian.

## 6. Flujo de datos

```
CandidatesPage → CandidatesTable (useCandidates → GET /api/v1/candidates)
  └── columna "Contacto"  ← Candidate.email / Candidate.phone
  └── CandidateFormModal (mode, candidate?)
        ├── defaultValues ← candidate.email / candidate.phone        [precarga edición]
        ├── create: payload plano (base + email + phone + companion*) → POST /api/v1/candidates
        ├── edit:   payload plano (base + email + phone + companion*, sin studentCode)
        │                                                          → PUT /api/v1/candidates/{id}
        ├── 400 → applyServerErrors → inline en `email` / `phone` o Alert raíz
        ├── 409 → root.serverError = ERROR_MESSAGES.candidateEmailAlreadyRegistered
        └── éxito → onOpenChange(false) + notify.success + onSuccess() (reload)

CandidateShowPage → CandidateDetailView (useCandidate → GET /api/v1/candidates/{id})
  └── candidateMapper.toDetailDomain → CandidateDetail.email / .phone (null → '')
        └── CandidateDetailCard → sección "Contacto" (o `—` si viene vacío)
```

## 7. Matriz de errores

| Operación           | Código                                      | Tratamiento                                                                                                          |
| ------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| POST / PUT          | 400 con `fields: ['email']`                 | `applyServerErrors` → error inline bajo el input `email` (`aria-invalid` + `role="alert"`); foco al primer inválido. |
| POST / PUT          | 400 con `fields: ['phone']`                 | Ídem, inline bajo `phone`.                                                                                           |
| POST / PUT          | 409 email duplicado con `fields: ['email']` | Error inline bajo `email` con el mensaje del backend; no se sobrescribe la raíz.                                     |
| POST / PUT          | 409 email duplicado sin campo mapeable      | `Alert` raíz con `ERROR_MESSAGES.candidateEmailAlreadyRegistered`.                                                   |
| POST / PUT          | 409 sin relación con el email               | `Alert` raíz con `ERROR_MESSAGES.candidateEmailAlreadyRegistered` (regla única, §5.1.4 punto 2).                     |
| POST / PUT          | 401                                         | Interceptor de `apiClient`. Sin cambios.                                                                             |
| GET lista / detalle | 400 / 403 / 404 / 409                       | `normalizeError` + helpers locales existentes. Sin cambios.                                                          |

No se modifica `src/shared/lib/api/normalize.ts` ni `map-validation-errors.ts`.

## 8. UX, accesibilidad y responsive

- **Errores inline:** `Input` ya emite `aria-invalid`, `aria-describedby={id-error}` y `aria-required` (`input.tsx:34-38,64-66`); `Field` emite el mensaje con `role="alert"` (`field.tsx:57-65`). El consumidor solo pasa `error={errors.<campo>?.message}`. No hay ARIA redundante que añadir (DESIGN_SYSTEM §20.9).
- **Foco:** el primer campo inválido recibe foco con `preventScroll: true`; el orden cubre candidato → contacto → acompañante (DESIGN_SYSTEM §20.8, §20.10).
- **`<form noValidate>`** se mantiene (línea 249) para que los mensajes sean los del schema en español y no los del navegador.
- **Carga / doble submit:** `useAsyncAction` bloquea el reenvío y `Button isLoading` / `loadingText` ya están en el footer (líneas 235-242); `Cancelar` permanece deshabilitado mientras `isLoading`. Sin cambios.
- **Confirmación:** `notify.success('Candidato creado correctamente' | 'Candidato actualizado correctamente')` tras cerrar el modal (líneas 182-190). Sin cambios de copy. El toast no es el único canal: el `Alert` raíz cubre el error.
- **Responsive formulario:** 1 columna en móvil y 2 en `sm` en los tres fieldsets; el `Modal size="xl"` con `overflow-y-auto` ya cubre pantallas bajas. No se cambia el `size`.
- **Responsive tabla:** sin `hideBelow` (diferido por decisión de producto). Mitigación por diseño: una sola columna agrupada en lugar de dos.
- **Responsive detalle:** el `<dl>` de la sección de contacto usa `sm:grid-cols-2`, igual que los bloques existentes.
- Checklist DS §20.15: jerarquía de encabezados sin saltos, `<legend>` en los tres fieldsets, labels asociados por `htmlFor`, foco visible, orden de tabulación lógico, sin información solo por color.

## 9. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Crear candidato con email y phone válidos: el `POST` incluye `email` y `phone` planos en la raíz; toast de éxito; el listado se recarga.
2. Editar candidato: los inputs vienen precargados con los valores de `candidate.email` / `candidate.phone`; el `PUT` incluye ambos; el `studentCode` del candidato sigue deshabilitado y ausente del `PUT`.
3. Validación de `email`: vacío → `El correo electrónico es obligatorio`; `correo` sin `@` → `Ingresa un correo electrónico válido`; error inline + `aria-invalid` + foco.
4. Validación de `phone`: vacío → `El teléfono es obligatorio`; `1234567890` (no empieza en 3), `300123456` (9 dígitos) y `30012345678` (11 dígitos) → mensaje de formato; no se puede superar `maxLength`.
5. Backend 400 con `fields: ['email']` o `['phone']` → error inline en el campo correspondiente; 409 sin campo → `Alert` raíz con el copy de `candidateEmailAlreadyRegistered`.
6. Backend 409 con `fields: ['email']` → error inline bajo `email`, sin `Alert` raíz duplicado.
7. Tabla: la columna "Contacto" muestra email y teléfono; fila legacy con `null` en ambos muestra `—`; en `< sm` aparece un único par `dt`/`dd` con ambos datos.
8. Detalle: la sección "Contacto" aparece entre "Información del candidato" y "Acompañante"; `—` cuando el valor llega vacío; la sección se renderiza también en el estado de carga (esqueletos) sin saltos de layout.
9. Regresión: crear/editar candidato sin tocar contacto, activar/desactivar, filtros y paginación del listado, y `GET /api/v1/candidates/{id}` con 403/404.
10. Accesibilidad: navegación solo con teclado por los tres bloques del formulario, `role="alert"` en los mensajes, foco al primer inválido, `legend` en cada `fieldset`, orden `h2` → `h3` → `h3` en el detalle.
