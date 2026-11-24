# Tarea pendiente — Login de elector sin MFA (cuentas de prueba)

## 1. Objetivo

Para el día de pruebas se usarán cuentas falsas de electores que no pueden recibir el código
OTP por correo. Con un flag de entorno, `/login` del portal electoral debe autenticar
**directamente** (sin pantalla MFA) usando el nuevo endpoint del backend, y redirigir a
`/portal`. Sin el flag, el flujo MFA actual queda intacto.

Decisiones confirmadas:

- El flag `VITE_ELECTOR_DIRECT_LOGIN=true` **reemplaza** el flujo de `/login` (no hay ruta nueva).
- Aplica a cualquier elector; la restricción real la hace el backend con
  `ELECTOR_DIRECT_LOGIN_ENABLED` (si está apagado responde 404).

## 1.1 Contrato backend (nuevo)

**`POST /api/v1/auth/electors/login-direct`**

```json
body: { "email": "juan.garcia@correounivalle.edu.co", "password": "SuperSecret123!" }
200 { "expiresIn": 3600 }   // + cookie HttpOnly con el access token (igual que mfa/verify)
400 Datos inválidos.
401 Credenciales inválidas.
404 Login directo deshabilitado en el backend.
```

Después del 200 se usa el endpoint existente `GET /api/v1/auth/electors/me` para obtener el
usuario, igual que tras `mfa/verify`.

## 2. Cambios

| Archivo | Acción |
|---|---|
| `src/shared/config/env.d.ts` | Añadir `readonly VITE_ELECTOR_DIRECT_LOGIN?: string` |
| `src/shared/config/env.config.ts` | Añadir `electorDirectLogin: env.VITE_ELECTOR_DIRECT_LOGIN === 'true'` |
| `.env.example` | Añadir `VITE_ELECTOR_DIRECT_LOGIN=false` |
| `src/shared/config/constants.ts` | `API_ENDPOINTS.electorAuth.loginDirect: '/api/v1/auth/electors/login-direct'` |
| `src/modules/auth/services/elector.service.ts` | Añadir `electorLoginDirect` |
| `src/modules/auth/services/index.ts` / `src/modules/auth/index.ts` | Exportar `electorLoginDirect` |
| `src/pages/auth/ElectorLoginPage.tsx` | Rama condicional en `handleCredentials` |

### 2.1 Servicio

En `elector.service.ts`:

```ts
export async function electorLoginDirect(credentials: LoginRequestDTO): Promise<string> {
  const { data } = await apiClient.post<MfaVerifyResponseDTO>(
    API_ENDPOINTS.electorAuth.loginDirect,
    credentials,
  )
  return data.accessToken
}
```

Mismo manejo del token que `electorVerifyMfa` (el backend lo manda en cookie; si `accessToken`
viene `undefined`, el flujo actual ya lo tolera vía cookie con `withCredentials`).

### 2.2 Página

En `ElectorLoginPage.tsx`, reutilizar la misma secuencia de `completeVerification`
(`src/modules/auth/components/MfaVerification.tsx`):

```ts
const navigate = useNavigate()
const setAuth = useAuthStore((s) => s.setAuth)

async function handleCredentials(data: LoginFormData): Promise<void> {
  if (envConfig.electorDirectLogin) {
    const token = await electorLoginDirect(data)
    const user = await electorGetCurrentUser(token)
    if (!user) throw buildError('business', 'No se pudo cargar tu sesión.')
    setAuth(user, token)
    navigate(roleHome(user.role), { replace: true })
    return
  }
  // flujo MFA actual sin cambios
}
```

- No escribir `ELECTOR_MFA_SESSION_KEY` en la rama directa.
- Errores: el `LoginForm` ya muestra errores del `handleCredentials`; mapear 404 a
  “El inicio de sesión directo no está habilitado.” y 401 al mensaje actual de credenciales.
- Opcional: badge discreto “Modo pruebas” en el `AuthShell` cuando el flag esté activo.

## 3. Tests

- `elector.service`: `electorLoginDirect` hace POST al endpoint correcto con el body.
- `ElectorLoginPage`:
  1. Flag activo + login OK → llama `electorGetCurrentUser`, `setAuth` y navega a `/portal`;
     no se renderiza `MfaVerification`.
  2. Flag activo + 401 → muestra error, permanece en el formulario.
  3. Flag apagado → se mantiene el flujo MFA (test existente sigue en verde).

## 4. Verificación

1. `npm run lint`, `npm run test`, `npm run build`.
2. Backend con `ELECTOR_DIRECT_LOGIN_ENABLED=true` y web con `VITE_ELECTOR_DIRECT_LOGIN=true`:
   iniciar sesión con una cuenta falsa → entra a `/portal` sin pedir código; recargar mantiene
   la sesión.
3. Con el flag web en `false` → aparece la pantalla MFA como hoy.
4. Tras el día de pruebas: apagar ambos flags (y en el build de producción no definirlo).

Depende de: `votium-api/plans/task-pendiente-login-elector-sin-mfa.plan.md`.
