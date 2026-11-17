# Task 110 — Flujo de recuperación de contraseña en ambos portales

> Implementa en `votium-web` el flujo multipaso de recuperación de contraseña para el portal
> electoral (`/login/recover`) y el portal de gestión (`/management/login/recover`),
> reemplazando el placeholder actual. Un único componente `PasswordRecoveryFlow` se reutiliza
> en ambas rutas, parametrizado por `portal`, textos e identidad visual de `AuthShell`.
> Esta tarea es solo de frontend: los endpoints `forgot-password` / `reset-password` ya existen
> en `votium-api` (TS-193).
>
> No se añaden librerías, no se modifican rutas, no se altera `PublicOnlyGuard` y no se
> persiste el código ni la contraseña.

---

## 1. Resumen

| Aspecto       | Decisión                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Alcance       | Dos páginas de recuperación + un componente de flujo compartido + servicios, tipos, schemas y constantes del módulo `auth`. |
| Rutas         | Sin cambios. `ROUTES.public.electorRecover` y `ROUTES.public.managementRecover` ya existen y están envueltas en `PublicOnlyGuard`. |
| Contrato HTTP | Gestión: `POST /api/v1/auth/forgot-password` / `POST /api/v1/auth/reset-password`.<br>Elector: `POST /api/v1/auth/electors/forgot-password` / `POST /api/v1/auth/electors/reset-password`. |
| Estado        | Máquina de estados en memoria: `email → sent → code → password → success`. Un refresh reinicia el flujo.                    |
| Seguridad     | El paso 2 muestra siempre el mismo mensaje genérico; nunca se revela si el correo existe.                                    |
| Reenvío       | Cooldown propio de 60 s (no reutilizar `MFA_RESEND_COOLDOWN_MS`, que es de 3 min).                                          |
| Código        | 6 dígitos numéricos, TTL de 15 min, un solo uso, máximo 5 intentos (el backend no distingue intentos agotados).             |
| Contraseña    | Mínimo 8, minúscula, mayúscula, número, carácter especial y confirmación coincidente.                                        |
| Persistencia  | Ninguna: ni `sessionStorage` ni `localStorage` para código, contraseña o progreso.                                          |
| Tests         | No hay Jest/RTL configurados; validación manual según la matriz de §9.                                                      |

## 2. Capas afectadas

- **`src/pages/auth/`** — composición de `AuthShell` + `PasswordRecoveryFlow` para ambos portales.
- **`src/modules/auth/`** — tipos, servicios HTTP, schemas Zod, helper de errores y componente de flujo.
- **`src/shared/config/constants.ts`** — endpoints, constantes de recuperación y mensajes en español.
- **Sin cambios:** `src/routes/index.tsx`, `AuthGuard`/`PublicOnlyGuard`, `src/shared/components/ui/*`,
  `src/shared/lib/api/*`, `src/shared/lib/sessionStorage.ts`, `src/shared/utils/*`.

La dirección de dependencias se mantiene: `pages` → `modules/auth` → `shared`. No se agregan
dependencias entre módulos ni se mueve Prisma/lógica de servidor (no aplica en este repo).

## 3. Contrato backend asumido

Fuente de verdad: `specs/ts-110-implementar-flujo-recuperacion-contrasena-web.spec.md`.

| Operación            | Request                                                    | Éxito | Errores relevantes                                                                                     |
| -------------------- | ---------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| `forgot-password`    | `{ email }`                                                | 200 `{ message }` siempre | 400 solo por email inválido. Dentro de cooldown responde 200 sin enviar correo. |
| `reset-password`     | `{ email, code, newPassword }`                             | 200 `{ message }` | 400 `RECOVERY_CODE_INVALID`, 409 `RECOVERY_CODE_ALREADY_USED`, 410 `RECOVERY_CODE_EXPIRED`, 400 validación. |

Notas de contrato que condicionan la UI:

- El código se consume recién en `reset-password`; no existe endpoint para validarlo antes.
- Intentos agotados → el backend responde `RECOVERY_CODE_INVALID`; la UI debe sugerir pedir un código nuevo.
- Un código de un portal no sirve en el otro; por eso los servicios eligen endpoint según `portal`.
- Los mensajes del backend están en inglés: nunca mostrarlos directamente.

## 4. Archivos

### Nuevos

| Archivo                                                      | Contenido                                                                                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `src/modules/auth/schemas/reset-password.schema.ts`          | `recoveryCodeSchema` (6 dígitos con `PASSWORD_RECOVERY_CODE_LENGTH`) y `resetPasswordSchema` con `superRefine`.   |
| `src/modules/auth/components/PasswordRecoveryFlow.tsx`       | Máquina de estados, formularios por paso, temporizadores, reenvío, mapeo de errores y render de los 5 pasos.       |

### Modificados

| Archivo                                              | Cambio                                                                                                                                                                                                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/config/constants.ts`                     | Añadir `PASSWORD_RECOVERY_CODE_LENGTH = 6`, `PASSWORD_RECOVERY_CODE_TTL_SECONDS = 15 * 60`, `PASSWORD_RECOVERY_RESEND_COOLDOWN_MS = 60_000`. Añadir `forgotPassword`/`resetPassword` a `API_ENDPOINTS.auth` y `API_ENDPOINTS.electorAuth`. Añadir mensajes `recovery*` a `ERROR_MESSAGES`. |
| `src/modules/auth/types/auth.dto.ts`                 | Añadir `RecoveryPortal`, `ForgotPasswordRequestDTO`, `ResetPasswordRequestDTO`, `MessageResponseDTO`.                                                                                                                                            |
| `src/modules/auth/types/index.ts`                    | Re-exportar los nuevos tipos.                                                                                                                                                                                                                    |
| `src/modules/auth/services/auth.service.ts`          | Añadir `requestPasswordRecovery(portal, email)` y `resetPassword(portal, payload)`, seleccionando `API_ENDPOINTS.auth` vs `API_ENDPOINTS.electorAuth` y usando `apiClient`.                                                                      |
| `src/modules/auth/services/index.ts`                 | Re-exportar `requestPasswordRecovery` y `resetPassword`.                                                                                                                                                                                         |
| `src/modules/auth/schemas/index.ts`                  | Re-exportar `recoveryCodeSchema`, `resetPasswordSchema` y sus tipos.                                                                                                                                                                             |
| `src/modules/auth/components/index.ts`               | Re-exportar `PasswordRecoveryFlow` y `PasswordRecoveryFlowProps`; retirar `RecoverForm`.                                                                                                                                                         |
| `src/pages/auth/ElectorRecoverPage.tsx`              | Reemplazar `CenteredPage` + `RecoverForm` por `AuthShell` (`badge="Portal electoral"`, `icon={Vote}`, `variant="primary"`) + `PasswordRecoveryFlow portal="elector"`. Mantener `usePage(...)` y el enlace de vuelta al login vía `AuthShell.links`. |
| `src/pages/auth/ManagementRecoverPage.tsx`           | Ídem con `badge="Portal de gestión"`, `icon={ShieldCheck}`, variante clara y `portal="management"`.                                                                                                                                               |

### Eliminado

| Archivo                                          | Motivo                                                                                                                                               |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/auth/components/RecoverForm.tsx`    | Su estado interno `sent` y su `onSubmit` de un solo paso no encajan con el wizard de 5 pasos. Solo lo usan las dos páginas que se reemplazan, así que se retira para evitar código muerto y una segunda implementación del paso 1. |

`src/modules/auth/schemas/recover.schema.ts` **se conserva** y se reutiliza como schema del paso 1.
`src/modules/auth/services/elector.service.ts` no se toca: los dos endpoints de recuperación se
centralizan en `auth.service.ts` porque ambos portales comparten implementación y solo cambia el
endpoint.

### Sin cambios (verificado)

| Archivo                                                     | Motivo                                                                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/index.tsx`                                      | Las rutas ya existen, ya usan `PublicOnlyGuard` y se resuelven por `ROUTES.public.*Recover`.                                 |
| `src/shared/components/auth/AuthGuard.tsx`                  | `PublicOnlyGuard` ya redirige a `roleHome(user.role)`. No se toca.                                                           |
| `src/shared/lib/api/normalize.ts`                           | Ya expone `ApiError.code` de `error`/`code` del backend. El mapeo a español es local al módulo `auth`.                      |
| `src/shared/utils/apply-server-errors.ts` / `map-validation-errors.ts` | Se reutilizan para 400 de validación.                                                                             |
| `src/shared/components/ui/*`                                | `Input`, `PasswordInput`, `Field`, `Alert`, `Note`, `Button`, `notify` ya cubren lo necesario.                              |
| `src/shared/lib/sessionStorage.ts`                          | La recuperación no persiste nada.                                                                                            |

## 5. Constantes y mensajes

En `src/shared/config/constants.ts`:

```ts
PASSWORD_RECOVERY_CODE_LENGTH: 6 as const
PASSWORD_RECOVERY_CODE_TTL_SECONDS: 15 * 60
PASSWORD_RECOVERY_RESEND_COOLDOWN_MS: 60_000
```

En `API_ENDPOINTS`:

```ts
auth: {
  // ...
  forgotPassword: '/api/v1/auth/forgot-password',
  resetPassword: '/api/v1/auth/reset-password',
},
electorAuth: {
  // ...
  forgotPassword: '/api/v1/auth/electors/forgot-password',
  resetPassword: '/api/v1/auth/electors/reset-password',
},
```

En `ERROR_MESSAGES` (español, junto al grupo de autenticación/recuperación):

| Clave                       | Mensaje                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `recoveryCodeInvalid`       | `El código es inválido o expiró. Solicita uno nuevo o revisa el código más reciente.`                    |
| `recoveryCodeExpired`       | `El código expiró. Solicita uno nuevo.`                                                                  |
| `recoveryCodeAlreadyUsed`   | `Este código ya fue utilizado. Solicita uno nuevo.`                                                      |
| `recoveryCodeResent`        | `Se envió un nuevo código.`                                                                              |
| `recoveryPasswordUpdated`   | `Tu contraseña se actualizó correctamente.`                                                              |

No se alteran claves existentes ni se añaden los códigos de recuperación a `SAFE_ERROR_CODES`
(sus mensajes del backend están en inglés; el helper local siempre traduce).

## 6. Tipos y servicios

### 6.1 Tipos (`types/auth.dto.ts`)

```ts
export type RecoveryPortal = 'management' | 'elector'

export interface ForgotPasswordRequestDTO {
  email: string
}

export interface ResetPasswordRequestDTO {
  email: string
  code: string
  newPassword: string
}

export interface MessageResponseDTO {
  message: string
}
```

Exportar todo desde `types/index.ts`.

### 6.2 Servicios (`services/auth.service.ts`)

```ts
export async function requestPasswordRecovery(
  portal: RecoveryPortal,
  email: string,
): Promise<MessageResponseDTO>

export async function resetPassword(
  portal: RecoveryPortal,
  payload: ResetPasswordRequestDTO,
): Promise<MessageResponseDTO>
```

- `const endpoints = portal === 'elector' ? API_ENDPOINTS.electorAuth : API_ENDPOINTS.auth`.
- `apiClient.post<MessageResponseDTO>(endpoints.forgotPassword, { email })` y
  `apiClient.post<MessageResponseDTO>(endpoints.resetPassword, payload)`.
- Devolver `data`; el componente no necesita el mensaje del backend, pero se mantiene el contrato.
- Exportar ambas desde `services/index.ts`.

No se usa `normalizeError` en los servicios: el patrón del proyecto es que `useAsyncAction`
normalice el error y el componente lo clasifique. `normalizeError` ya conserva `code`, `status`
y `fields`, que son los datos que necesita el helper español.

## 7. Schemas

### 7.1 Reutilización del email

- El paso 1 usa `recoverSchema` de `schemas/recover.schema.ts` sin cambios
  (`min(1)` + `email()`), ya en español.
- El email se conserva en el estado del flujo (`email`) y, al volver al paso 1, se precarga con
  `emailForm.reset({ email })`.

### 7.2 `reset-password.schema.ts`

```ts
import { z } from 'zod'
import { PASSWORD_RECOVERY_CODE_LENGTH } from '@/shared/config/constants'

export const recoveryCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{${PASSWORD_RECOVERY_CODE_LENGTH}}$`),
      `Ingresa el código de ${PASSWORD_RECOVERY_CODE_LENGTH} dígitos de tu correo`,
    ),
})

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .regex(/[a-z]/, 'La contraseña debe incluir una letra minúscula')
      .regex(/[A-Z]/, 'La contraseña debe incluir una letra mayúscula')
      .regex(/[0-9]/, 'La contraseña debe incluir al menos un número')
      .regex(/[^A-Za-z0-9\s]/, 'La contraseña debe incluir al menos un carácter especial'),
    confirmPassword: z.string().min(1, 'Debes confirmar la contraseña'),
  })
  .superRefine((data, ctx) => {
    if (data.confirmPassword !== data.newPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Las contraseñas no coinciden',
      })
    }
  })
```

- Exportar `recoveryCodeSchema`, `resetPasswordSchema`, `RecoveryCodeFormData`,
  `ResetPasswordFormData` desde `schemas/index.ts`.
- La regla de minúscula es obligatoria en recuperación aunque hoy no exista en
  `modules/users/schemas/user-form.schema.ts`; el backend la exige.
- `recoveryCodeSchema` replica la regla de `mfaCodeSchema` pero con la constante de recuperación,
  para que el `maxLength` del input y la validación no diverjan.

## 8. Componente `PasswordRecoveryFlow`

### 8.1 Props y máquina de estados

```ts
interface PasswordRecoveryFlowProps {
  portal: RecoveryPortal
  loginHref: string
  title: string
  subtitle?: string
}

type RecoveryStep = 'email' | 'sent' | 'code' | 'password' | 'success'
```

- Estado: `step`, `email`, `code`, `expiresAt`, `cooldownUntil`, `remaining`, `cooldown`,
  `invalidCodeAttempts`, `resendNotice`, `resetError`.
- `expiresAt` y `cooldownUntil` se calculan con `Date.now()` al recibir el 200 de
  `forgot-password`, tanto en el envío inicial como en el reenvío.
- `remaining` y `cooldown` se derivan de esos timestamps con la misma lógica de
  `MfaVerification` (`secondsUntil` + intervalo de 1 s). Los timers se limpian al desmontar y al
  cambiar de paso.
- Un intervalo único actualiza ambos countdowns mientras `step` es `code` o `password`.

### 8.2 Formularios

El componente instancia los tres `useForm` una sola vez (hooks incondicionales) y renderiza según
`step`:

| Paso       | Hook                        | Schema                | Foco |
| ---------- | --------------------------- | --------------------- | ---- |
| `email`    | `emailForm`                 | `recoverSchema`       | `email` |
| `code`     | `codeForm`                  | `recoveryCodeSchema`  | `recovery-code` |
| `password` | `passwordForm`              | `resetPasswordSchema` | `newPassword` |
| `sent`     | —                           | —                     | `h1` |
| `success`  | —                           | —                     | `h1` |

- Cada paso renderiza su propio `<h1 tabIndex={-1}>`; al cambiar `step`, un `useEffect` enfoca el
  `h1` con `preventScroll: true` (patrón `MfaVerification` / `ManagementLoginPage`).
- El indicador de progreso es `Paso X de 4` para `email`, `sent`, `code` y `password`
  (`email`=1, `sent`=2, `code`=3, `password`=4). En `success` no se muestra.
- `noValidate` en todos los `<form>` para que los mensajes sean los del schema en español.

### 8.3 Paso 1 — solicitar correo

- `Input` email: `type="email"`, `inputMode="email"`, `autoComplete="email"`, `required`,
  placeholder `correo@ejemplo.com`.
- Submit: `requestAction.run(data.email)`.
- `requestAction = useAsyncAction((email) => requestPasswordRecovery(portal, email), { onSuccess, onError })`.
- `onSuccess`: guardar `email`, calcular `expiresAt`/`cooldownUntil`, resetear `codeForm`,
  limpiar `resendNotice`/`resetError`, `setStep('sent')`.
- `onError`: `applyServerErrors(err, emailForm.setError, ['email'])`; si es `network`/`timeout`/
  `5xx`, mostrar `recoveryErrorMessage` en un `Alert` raíz.
- Botón `Enviar código` con `isLoading`/`loadingText="Enviando…"` y `disabled`.
- Enlace secundario de vuelta al login vía `AuthShell.links` (lo aporta la página).

### 8.4 Paso 2 — confirmación genérica

- `<h1>Revisa tu correo</h1>`.
- `Alert variant="success" role="status"` con el texto **idéntico siempre**:
  `Si existe una cuenta con ese correo, enviamos un código de recuperación.`
- `Note variant="info"`: el código vence en 15 minutos y es de 6 dígitos.
- Botón `Continuar` → `setStep('code')`.
- Botón secundario `Usar otro correo` → `setStep('email')` con el email precargado.
- No se muestran errores de “correo no encontrado” ni se consulta si la cuenta existe.

### 8.5 Paso 3 — ingresar código

- `<h1>Ingresa el código</h1>`.
- `Input` de código: `inputMode="numeric"`, `autoComplete="one-time-code"`,
  `maxLength={PASSWORD_RECOVERY_CODE_LENGTH}`, `required`, placeholder con 6 dígitos.
  Filtrado de no dígitos con `onBeforeInput` (patrón `MfaVerification`).
- `Note`/`Alert` con la vigencia:
  - Con tiempo restante: `El código expira en {mm:ss}.`
  - Si `remaining <= 0`: `Alert variant="warning"` con `ERROR_MESSAGES.recoveryCodeExpired` y
    botón para solicitar un código nuevo; el botón `Continuar` se deshabilita.
- Submit: validación de formato con `codeForm`, guardar `code` y `setStep('password')`.
  **No hay llamada HTTP en este paso.**
- Reenvío:
  - `resendAction = useAsyncAction(() => requestPasswordRecovery(portal, email), { onSuccess, onError })`.
  - Botón secundario deshabilitado mientras `resendAction.isLoading` o `cooldown > 0`.
  - Texto con countdown: `Reenviar código (1:00)` cuando `cooldown > 0`.
  - `onSuccess`: recalcular `expiresAt`/`cooldownUntil`, `codeForm.reset({ code: '' })`,
    `setCode('')`, `setResendNotice(ERROR_MESSAGES.recoveryCodeResent)` y permanecer en `code`.
  - `onError`: `Alert variant="error"` con `recoveryErrorMessage`, sin perder el código ya escrito.
  - Tras un reenvío exitoso, `Alert variant="success" role="status"` con
    `ERROR_MESSAGES.recoveryCodeResent` y una `Note` que indique usar el código más reciente
    porque el anterior dejó de ser válido.
- Botón secundario `Cambiar correo` → `setStep('email')` con el email precargado.

### 8.6 Paso 4 — nueva contraseña

- `<h1>Nueva contraseña</h1>`.
- Dos `PasswordInput`:
  - `id="newPassword"`, label `Nueva contraseña`, `autoComplete="new-password"`, `required`.
  - `id="confirmPassword"`, label `Confirmar contraseña`, `autoComplete="new-password"`, `required`.
- Reglas visibles (lista o `Note`): mínimo 8, una minúscula, una mayúscula, un número, un carácter
  especial y que la confirmación coincida.
- Submit: `resetAction.run({ email, code, newPassword: data.newPassword })`.
  `confirmPassword` no se envía al backend.
- `resetAction = useAsyncAction((payload) => resetPassword(portal, payload), { onSuccess, onError })`.
- `onSuccess`: limpiar `email`, `code`, formularios, timestamps, `resetError` e
  `invalidCodeAttempts`; `setStep('success')`.
- `onError`: primero `applyServerErrors(err, passwordForm.setError, ['newPassword', 'confirmPassword'])`
  para 400 de validación estándar; después clasificar el error de negocio con
  `recoveryErrorMessage`:
  - `RECOVERY_CODE_INVALID`: `Alert variant="error"` con `recoveryCodeInvalid`, botón
    `Volver al código` (`setStep('code')`) y, si `invalidCodeAttempts >= 2`, botón
    `Solicitar un código nuevo` (`setStep('email')`). Incrementar `invalidCodeAttempts`.
  - `RECOVERY_CODE_EXPIRED`: `Alert variant="error"` con `recoveryCodeExpired`, botón
    `Solicitar un código nuevo` → `setStep('email')` con email precargado.
  - `RECOVERY_CODE_ALREADY_USED`: `Alert variant="error"` con `recoveryCodeAlreadyUsed`, botón
    `Solicitar un código nuevo` → `setStep('email')` con email precargado.
  - `network`/`timeout`/`5xx`: `Alert variant="error"` con mensaje de reintento, conservando
    email, código y contraseña escritos.
  - Otro 400 sin campos: `Alert` raíz con un mensaje general en español.
- Botón `Restablecer contraseña` con `isLoading`/`loadingText="Actualizando…"` y `disabled`.
- Botón secundario `Volver al código` → `setStep('code')` conservando el email.
- No iniciar sesión automáticamente.

### 8.7 Paso 5 — éxito

- `<h1>Contraseña actualizada</h1>`.
- `Alert variant="success" role="status"` con `ERROR_MESSAGES.recoveryPasswordUpdated`
  (`aria-live="polite"` implícito en `role="status"`).
- Botón `Ir al inicio de sesión` que ejecuta `navigate(loginHref, { replace: true })`.
- No se muestra código, contraseña ni email; el estado del wizard ya quedó limpio.

### 8.8 Navegación entre pasos

| Desde      | Acciones                                                                 |
| ---------- | ------------------------------------------------------------------------ |
| `email`    | Enviar código → `sent`; volver al login vía `AuthShell`.                  |
| `sent`     | Continuar → `code`; usar otro correo → `email` (email precargado).       |
| `code`     | Continuar → `password`; reenviar; cambiar correo → `email`.              |
| `password` | Enviar reset → `success`; volver al código → `code`; reiniciar → `email`. |
| `success`  | Ir al login del portal.                                                   |

Nunca se pierde el email al retroceder. No se crean rutas por paso ni se modifica la URL.

## 9. Mapeo de errores

`schema` y `normalize.ts` no conocen los códigos de recuperación: hoy un 400/410 cae en
`unexpected` y un 409 en `conflict` (candidatos). Por eso el módulo `auth` implementa:

```ts
function recoveryErrorMessage(error: ApiError): string
```

Orden de resolución:

1. Por `error.code`:
   - `RECOVERY_CODE_INVALID` → `ERROR_MESSAGES.recoveryCodeInvalid`
   - `RECOVERY_CODE_EXPIRED` → `ERROR_MESSAGES.recoveryCodeExpired`
   - `RECOVERY_CODE_ALREADY_USED` → `ERROR_MESSAGES.recoveryCodeAlreadyUsed`
2. `network` / `timeout` / `status >= 500` → `error.message` ya normalizado por el proyecto
   (mensaje de reintento), sin perder el formulario.
3. Si hay `error.fields`, se propagan con `applyServerErrors` y el helper no agrega mensaje raíz
   duplicado.
4. Cualquier otro caso → un mensaje general en español (`Revisa la información e inténtalo de
   nuevo.`), nunca `error.rawMessage` ni el mensaje en inglés del backend.

El helper vive como función privada de `PasswordRecoveryFlow.tsx` (es el único consumidor) y no se
agrega a `shared/` para evitar una abstracción especulativa.

| Operación        | Código/estado              | Tratamiento en UI                                                                 |
| ---------------- | -------------------------- | --------------------------------------------------------------------------------- |
| `forgot`         | 400 con `fields.email`     | Error inline en `email`; foco al campo.                                            |
| `forgot`         | network / timeout / 5xx    | `Alert` raíz de reintento; no avanzar al paso 2.                                   |
| `forgot`         | 200 (existente o no)       | Avanzar siempre al paso 2 genérico.                                                |
| `reset`          | 400 `RECOVERY_CODE_INVALID`| Alerta + volver al código + reinicio tras intentos repetidos.                      |
| `reset`          | 410 `RECOVERY_CODE_EXPIRED`| Alerta + reiniciar en paso 1 con email precargado.                                 |
| `reset`          | 409 `RECOVERY_CODE_ALREADY_USED` | Alerta + reiniciar en paso 1 con email precargado.                         |
| `reset`          | 400 con `fields`           | Errores inline en `newPassword`/`confirmPassword`; el resto a `root.serverError`.  |
| `reset`          | network / timeout / 5xx    | Alerta de reintento conservando email, código y contraseña.                        |

No se modifica `normalize.ts` ni `map-validation-errors.ts`.

## 10. Páginas

### 10.1 `ElectorRecoverPage`

- Mantener `usePage('Recuperar contraseña de elector')`.
- Sustituir `CenteredPage` por `AuthShell` con:
  - `badge="Portal electoral"`, `icon={Vote}`, `variant="primary"`.
  - `links={[{ label: 'Volver al inicio de sesión', href: ROUTES.public.electorLogin }]}`.
- Renderizar `<PasswordRecoveryFlow portal="elector" loginHref={ROUTES.public.electorLogin} title="Recuperación de contraseña de elector" subtitle="Ingresa tu correo y te enviaremos un código de recuperación." />`.
- Eliminar el `onSubmit` vacío y la importación de `RecoverForm`.

### 10.2 `ManagementRecoverPage`

- Mantener `usePage('Recuperar contraseña de gestión')`.
- `AuthShell` con `badge="Portal de gestión"`, `icon={ShieldCheck}` y variante clara (la que usa
  `ManagementLoginPage` por defecto).
- `links` con vuelta a `ROUTES.public.managementLogin`.
- `<PasswordRecoveryFlow portal="management" loginHref={ROUTES.public.managementLogin} title="Recuperación de contraseña" subtitle="Recuperación compartida para administradores y auditores." />`.

Ambas páginas siguen siendo composición pura: no llaman servicios ni contienen validaciones.

## 11. Accesibilidad y UX

- Un solo `h1` por paso, enfocado al cambiar de paso con `tabIndex={-1}`.
- Confirmación de envío, reenvío y éxito con `role="status"` / `aria-live="polite"`.
- Errores de servidor con `Alert role="alert"` (valor por defecto) y errores de campo vía
  `Field`/`Input` (`aria-invalid`, `aria-describedby`, `role="alert"`).
- `autoComplete`: `email`, `one-time-code`, `new-password`; no se usa `current-password`.
- Input de código: `inputMode="numeric"`, filtrado de no dígitos, `maxLength=6`.
- Nunca anunciar el valor del código ni de la contraseña.
- Botones con `isLoading`/`loadingText` y `disabled` durante operaciones; doble submit bloqueado
  por `useAsyncAction` y por el `disabled`.
- Mantener foco visible, orden de tabulación lógico y navegación completa por teclado.
- No usar color como único indicador de error/éxito; los `Alert` ya incluyen icono y texto.

## 12. Flujo de datos

```
ElectorRecoverPage / ManagementRecoverPage
  └── AuthShell (badge, icono, variante, link al login)
        └── PasswordRecoveryFlow portal loginHref title subtitle
              ├── email  → requestPasswordRecovery(portal, email)
              │              └── POST {API_ENDPOINTS.{auth|electorAuth}.forgotPassword}
              ├── sent   → mensaje genérico (sin llamada)
              ├── code   → validación local + reenvío
              │              └── POST forgotPassword (cooldown 60 s)
              ├── password → resetPassword(portal, { email, code, newPassword })
              │              └── POST {API_ENDPOINTS.{auth|electorAuth}.resetPassword}
              └── success → botón → navigate(loginHref, { replace: true })
```

No se usa `useAuthStore`, `sessionStorage` ni interceptor de autenticación en este flujo. Un
refresh desmonta el componente y reinicia en `email`.

## 13. Plan de pruebas

### Unitarias

- No aplica: el proyecto no tiene Jest/RTL configurados y el spec excluye pruebas automatizadas.
- Verificación estática: `npm run format` → `npm run lint` → `npm run build`.

### Integración / manual (por cada portal)

1. Email válido → paso 2 genérico.
2. Email inexistente → mismo paso 2 genérico, sin revelar existencia.
3. Email inválido → error inline, no avanza.
4. Código correcto + contraseña válida → éxito; login con la nueva contraseña.
5. Código incorrecto → `RECOVERY_CODE_INVALID`; reintentar hasta agotar intentos y comprobar el
   ofrecimiento de pedir código nuevo.
6. Código expirado (esperar 15 min o sembrar expiración) → `RECOVERY_CODE_EXPIRED`.
7. Reutilizar código ya usado → `RECOVERY_CODE_ALREADY_USED`.
8. Reenvío antes de 60 s → botón deshabilitado con countdown.
9. Reenvío después de 60 s → nuevo correo; el código anterior deja de funcionar y el campo se limpia.
10. Contraseña débil y confirmación distinta → errores de campo.
11. Error de red / 5xx en forgot y reset → mensaje de reintento sin perder datos.
12. Con sesión activa, entrar a la ruta de recuperación → redirección al portal por
    `PublicOnlyGuard`.
13. Recorrido solo con teclado y lector de pantalla: foco por paso, anuncios de envío/éxito.
14. Cross-portal: un código de gestión no funciona en la ruta electoral ni viceversa (los
    servicios deben apuntar a endpoints distintos).
15. Refresh en cualquier paso → vuelve al paso 1 sin código ni contraseña persistidos.

### Regresión

- Login de gestión y login de elector siguen funcionando (incluido MFA).
- `npm run build`, `npm run lint` y `npm run format:check` pasan.

## 14. Riesgos y notas

| Riesgo                               | Mitigación                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Enumeración de cuentas               | El paso 2 siempre muestra el mismo mensaje; nunca consultar ni mostrar “correo no registrado”.               |
| Código anterior tras reenvío         | La UI limpia el campo y avisa que debe usarse el código más reciente; el backend invalida el anterior.        |
| Cooldown solo en cliente             | El countdown es aproximado; el servidor es la fuente de verdad y responde 200 sin enviar dentro del cooldown. |
| Intentos agotados indistinguibles    | Tras 2 fallos `RECOVERY_CODE_INVALID` se ofrece “Solicitar un código nuevo” y reinicio al paso 1.              |
| Carrera de timers al cambiar de paso | Un único intervalo, limpieza en `useEffect` y timestamps en estado/refs; nunca se confía en el contador para la seguridad. |
| `normalize.ts` traduce 409 a candidatos | El helper local resuelve primero por `error.code`, ignorando el mensaje genérico.                          |
| Reglas de contraseña duplicadas      | `resetPasswordSchema` replica el backend (incluida minúscula); si cambian, actualizar ambos lados.            |
| Componente grande                    | Se mantiene en un archivo como `MfaVerification` (≈350 líneas), con subcomponentes privados por paso; no se crea una abstracción compartida especulativa. |
| Código/contraseña en memoria         | Solo estado React efímero; no `sessionStorage`, no logs, no `rawMessage`.                                     |
| `PublicOnlyGuard`                    | No se modifica; las rutas siguen redirigiendo según `roleHome(user.role)`.                                    |

## 15. Criterios de aceptación

- [ ] Ambos portales completan los 5 pasos en su propia ruta, sin cambiar de URL.
- [ ] Se reutiliza `PasswordRecoveryFlow` con textos e identidad visual por portal.
- [ ] El paso 2 es siempre genérico, incluso con correo inexistente.
- [ ] El código acepta exactamente 6 dígitos y muestra vigencia y reenvío con cooldown de 60 s.
- [ ] La contraseña valida mínimo 8, minúscula, mayúscula, número, especial y confirmación.
- [ ] `RECOVERY_CODE_INVALID`, `RECOVERY_CODE_EXPIRED` y `RECOVERY_CODE_ALREADY_USED` muestran
      mensajes en español y ofrecen pedir un código nuevo.
- [ ] El éxito se anuncia con `role="status"` y navega al login correcto sin iniciar sesión.
- [ ] Con sesión activa, las rutas siguen redirigiendo al portal correspondiente.
- [ ] No se persisten código ni contraseña; un refresh reinicia el flujo.
- [ ] `npm run build`, `npm run lint` y `npm run format:check` pasan.
