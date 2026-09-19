# Tarea 166 — Actualizar la integración de los endpoints de autenticación y sesión del elector

> Migra el contrato del elector de la Tarea 112 (`plans/elector-mfa-login-implementation.md`)
> desde `POST /api/v1/electors/auth/*` y `GET /api/v1/electors/me` a los nuevos endpoints
> bajo `/api/v1/auth/electors/*`, con códigos de éxito **201** en `verify` y `resend`.
> El flujo de UI, temporizador MFA, persistencia, restauración de sesión y protección de
> rutas ya está integrado; esta tarea solo cambia el contrato HTTP y valida el resto.

---

## 1. Decisiones confirmadas

| Tema                     | Decisión                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login (200)              | `POST /api/v1/auth/electors/login` → `{ sessionId, expiresIn, mfaRequired, message }`. `electorLogin` ya lo procesa a `MfaPending` (`expiresAt = now + expiresIn*1000`). 400 → `applyServerErrors` (detalles en `details`/`errors`); 401 → `normalizeError` (muestra `rawMessage` si `code === 'INVALID_CREDENTIALS'`, ya en `SAFE_ERROR_CODES`). Sin cambios de código en el servicio. |
| Verify (201)             | `POST /api/v1/auth/electors/mfa/verify` → `{ accessToken, expiresIn }`. Axios resuelve 201 como éxito (`validateStatus` 2xx por defecto); `electorVerifyMfa` devuelve `accessToken`. **Expiración del JWT: reactiva** (decisión confirmada) → el `expiresIn` del verify no se persiste ni dispara auto-logout; el 401 posterior lo resuelve el interceptor (`auth401.ts`).              |
| Resend (201)             | `POST /api/v1/auth/electors/mfa/resend` con `{ sessionId }` → `{ message }`. Tras reenviar, el contador se reinicia al **TTL fijo `MFA_CODE_TTL_SECONDS` (300 s)** (decisión confirmada; el backend no devuelve un nuevo `expiresIn`). `electorResendMfaCode` ya lo hace. 400/401 → `classifyMfaError` (401 → `SESSION_EXPIRED` → `onExpired`).                                         |
| Me (200)                 | `GET /api/v1/auth/electors/me` con `Authorization: Bearer <token>` → `{ user: { id, role, name, email } }`. `electorGetCurrentUser` → `toAuthUser`; 401/403/404 → `null` (patrón `getCurrentUser`). Sin cambios.                                                                                                                                                                        |
| Naming / claves          | Se conserva `API_ENDPOINTS.electorAuth` y los nombres `electorLogin` / `electorVerifyMfa` / `electorResendMfaCode` / `electorGetCurrentUser`. Solo cambian las URLs.                                                                                                                                                                                                                    |
| Interceptor 401          | `AUTH_401_ENDPOINTS` (`axios.ts:8-15`) referencia `API_ENDPOINTS.electorAuth.*` → se actualiza automáticamente con las nuevas rutas. **Sin cambio de código en `axios.ts`.** El 401 de login/MFA sigue siendo local (no dispara `handleUnauthorized` global).                                                                                                                           |
| Persistencia / seguridad | `sessionStorage` (estándar del proyecto, `session-persistence-fix.md`): `AUTH_SESSION_KEY = { user, token }` y `ELECTOR_MFA_SESSION_KEY` (MFA pendiente). Sin cambios.                                                                                                                                                                                                                  |
| Restauración de sesión   | `SessionRestorer` ya es role-aware (`user.role === 'ELECTOR'` → `electorGetCurrentUser`). Sin cambios.                                                                                                                                                                                                                                                                                  |
| Protección de rutas      | `PublicOnlyGuard` en `/login` y `AuthGuard allowedRoles=[ELECTOR]` en `ElectorLayout`; redirect a `roleHome(ELECTOR)` = `/portal`. Sin cambios.                                                                                                                                                                                                                                         |
| Temporizador MFA         | `MfaVerification` ya usa `mfa.expiresAt` (derivado del `expiresIn` del login) para el contador, y deshabilita "Reenviar código" durante envío/cooldown (`resendDisabled = sending                                                                                                                                                                                                       |     | cooldown > 0`). Sin cambios. |

## 2. Archivos

### Modificados

| Archivo                          | Cambio                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts` | Sustituir las 4 rutas de `API_ENDPOINTS.electorAuth`: `login: '/api/v1/electors/auth/login'` → `'/api/v1/auth/electors/login'`; `mfaVerify: '/api/v1/electors/auth/mfa/verify'` → `'/api/v1/auth/electors/mfa/verify'`; `mfaResend: '/api/v1/electors/auth/mfa/resend'` → `'/api/v1/auth/electors/mfa/resend'`; `me: '/api/v1/electors/me'` → `'/api/v1/auth/electors/me'`. |

### Sin cambios (verificación por propagación de la constante)

- `src/modules/auth/services/elector.service.ts` y `services/index.ts` / `auth/index.ts` — usan `API_ENDPOINTS.electorAuth.*`.
- `src/shared/lib/api/axios.ts` — `AUTH_401_ENDPOINTS` se actualiza vía la constante.
- `src/modules/auth/components/MfaVerification.tsx` y `LoginForm.tsx` — contador, cooldown, clasificación de errores y foco ya operan sobre el contrato.
- `src/pages/auth/ElectorLoginPage.tsx` y `ManagementLoginPage.tsx` — orquestación login → MFA ya integrada.
- `src/shared/stores/useAuthStore.ts`, `SessionRestorer.tsx`, `AuthGuard.tsx`, `sessionStorage.ts` — persistencia y guardias sin cambios.
- `src/modules/auth/types/auth.dto.ts` — `LoginResponseDTO` / `MfaVerifyResponseDTO` ya cubren `sessionId`, `expiresIn`, `mfaRequired`, `message`, `accessToken`.

Nada se crea ni se elimina.

## 3. Mapeo de errores (existente, no se introduce código nuevo)

| Endpoint   | Código      | Comportamiento (ya implementado)                                                                                                                      |
| ---------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| login      | 400         | `applyServerErrors` → errores por campo en el formulario.                                                                                             |
| login      | 401         | `normalizeError` → muestra `rawMessage` si `code === 'INVALID_CREDENTIALS'`; si no hay `code`, genérico de 401 (mismo trato que el login de gestión). |
| mfa/verify | 400         | `classifyMfaError` → "Código inválido…" (no expirado).                                                                                                |
| mfa/verify | 401         | `classifyMfaError` → `SESSION_EXPIRED` → `onExpired` (vuelve a credenciales y limpia `ELECTOR_MFA_SESSION_KEY`).                                      |
| mfa/resend | 400         | `classifyMfaError` → error de resend con `notify`/`Alert`.                                                                                            |
| mfa/resend | 401         | `classifyMfaError` → `SESSION_EXPIRED` → `onExpired`.                                                                                                 |
| me         | 401/403/404 | `electorGetCurrentUser` → `null` (sesión no válida).                                                                                                  |
| me         | 401         | Excluido del redirect global: el endpoint está en `AUTH_401_ENDPOINTS` (vía constante).                                                               |

## 4. Verificación

- `npm run format` → `npm run lint` → `npm run build`.
- Matriz manual (misma del plan 112, ahora contra el nuevo contrato):
  - Credenciales válidas → `POST /api/v1/auth/electors/login` 200 → toast + paso MFA en la misma ruta (sin cambio de URL); recarga conserva el paso (releer `ELECTOR_MFA_SESSION_KEY`).
  - Contador muestra `expiresIn` del login (mm:ss); "Reenviar código" deshabilitado durante el cooldown; código expirado → aviso "El código ha expirado".
  - Código correcto → `POST /api/v1/auth/electors/mfa/verify` 201 → `GET /api/v1/auth/electors/me` 200 → `setAuth(user, token)` → redirect `/portal`.
  - Reenvío → `POST /api/v1/auth/electors/mfa/resend` 201 → toast; contador reiniciado a 300 s.
  - Código erróneo → 400 → error inline "Código inválido…"; sesión MFA caducada → 401 → vuelve a credenciales.
  - Credenciales inválidas → 401 → mensaje de credenciales en el formulario; 400 → errores por campo.
  - Reload dentro de `/portal` → `SessionRestorer` restaura vía `/api/v1/auth/electors/me` (usuario `role: "ELECTOR"`), logout → `/login`. Un elector nunca cae en `/management`.
  - Con DevTools: verificar que las peticiones usan `/api/v1/auth/electors/*` y que ningún call usa `/api/v1/electors/auth/*` ni `/api/v1/electors/me`.
