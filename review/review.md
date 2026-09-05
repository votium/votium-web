# Revisión: utilidades implementadas y flujo de autenticación

Fecha: 2026-09-05
Ámbito: `src/shared/hooks`, `src/shared/lib/api`, `src/shared/utils` y módulo `auth`.

---

## 1. Utilidades implementadas

### 1.1 `useClickOutside`

- **Archivo:** `src/shared/hooks/useClickOutside.ts`
- **Objetivo:** detectar clics (mouse o táctil) que ocurren fuera de un elemento concreto.
- **Qué resuelve:** cerrar menús, _dropdowns_, selects o _popovers_ cuando el usuario hace clic fuera de ellos, sin depender de la lógica de cada componente.
- **Casos de uso:** se usa en `searchable-select.tsx` para cerrar la lista de opciones al hacer clic fuera. El parámetro `enabled` permite desactivar el efecto (p. ej. mientras el listado está cerrado).

### 1.2 `useAsyncAction`

- **Archivo:** `src/shared/hooks/useAsyncAction.ts`
- **Objetivo:** envolver una operación asíncrona y exponer su estado: `isLoading`, `error`, `data`, `isSuccess`, `run` y `reset`.
- **Qué resuelve:** unificar la gestión de cargas, errores normalizados (`ApiError`) y llamadas de retorno (`onSuccess` / `onError`), evitando repetir la misma lógica en cada formulario o acción.
- **Detalles útiles:** evita invocaciones concurrentes con `loadingRef` (si una llamada está en curso, `run` devuelve `undefined`), e ignora errores de cancelación (`causedByCancel`).
- **Casos de uso:** enviar formularios, APT de botones de guardar, verificar códigos, etc.

### 1.3 `useFocusTrap`

- **Archivo:** `src/shared/hooks/useFocusTrap.ts` (el listado del pedido lo llamaba `useFocusTap`; el nombre real es `useFocusTrap`).
- **Objetivo:** mantener el foco del teclado dentro de un contenedor mientras está activo.
- **Qué resuelve:** accesibilidad. Un usuario que navega con `Tab` no puede "escaparse" del diálogo o modal hacia el contenido de fondo; al desactivarse, se restaura el foco al elemento previo.
- **Casos de uso:** modales. Se usa en `modal.tsx` (línea 43: `useFocusTrap(dialogRef, open)`). Soporta un foco inicial opcional (`initialFocusRef`).

### 1.4 `useReducedMotion`

- **Archivo:** `src/shared/hooks/useReducedMotion.ts`
- **Objetivo:** detectar si el usuario ha solicitado reducir las animaciones en su sistema (`prefers-reduced-motion: reduce`).
- **Qué resuelve:** respetar las preferencias de accesibilidad y evitar animaciones que puedan causar mareos o molestias.
- **Detalles:** se actualiza en tiempo real si el usuario cambia la preferencia mientras la app está abierta (usa `addEventListener('change')`).
- **Casos de uso:** `spinner.tsx` desactiva la rotación/animación del indicador de carga cuando `reducedMotion` es `true`.

### 1.5 `deduplicateRequest` (dedupe)

- **Archivo:** `src/shared/lib/api/dedupe.ts`
- **Objetivo:** evitar lanzar dos veces la misma petición asíncrona mientras una copia está "en vuelo".
- **Qué resuelve:** si dos componentes solicitan la misma información a la vez (p. ej. montar varias vistas que consultan lo mismo), solo se ejecuta una llamada al servidor y todos reciben la misma promesa.
- **Implementación:** un `Map` con la `key` de la petición; la entrada se elimina cuando la promesa termina (`.finally`).
- **Casos de uso:** peticiones de datos compartidos, catálogos o recursos que varios componentes solicitan al cargar la página.

### 1.6 `cn`

- **Archivo:** `src/shared/utils/cn.ts`
- **Objetivo:** combinar clases CSS de forma condicional.
- **Qué resuelve:** construir la prop `className` sin concatenar cadenas manualmente.
- **Comportamiento:** acepta strings, números, arrays (recursivo) y objetos (añade la clave si su valor es "truthy"); descarta valores falsos (`false`, `null`, `undefined`).
- **Casos de uso:** es la utilidad base de todos los componentes de UI (botones, inputs, badges, etc.) para aplicar clases según variantes/estados.

---

## 2. Revisión de comportamiento del flujo de autenticación

### 2.1 Caso 1: recargar la página en la pantalla de código MFA vuelve al login

**Comportamiento reportado:**

1. Se inicia sesión con credenciales correctas.
2. La app muestra el formulario del código de verificación (`MfaVerification`).
3. Si se recarga (F5), se vuelve al login y ya no se puede reenviar el código; hay que volver a escribir las credenciales.

**Causa raíz:**

- El estado de la sesión MFA pendiente vive **solo en el estado local del componente**. En `ManagementLoginPage.tsx`:

  ```tsx
  const [mfa, setMfa] = useState<MfaPending | null>(null) // línea 11
  ```

  y `handleCredentials` lo rellena tras el login (líneas 13-16).

- El `sessionId` devuelto por el backend en `managementLogin` (`auth.service.ts:28-33`) es **transitorio** y **no se persiste** en ningún almacenamiento (`sessionStorage`, `localStorage`, cookie, etc.).
- Al recargar la página, el componente se monta de nuevo, `mfa` vuelve a ser `null` y se muestra el formulario de credenciales. Es decir, el código MFA queda "huérfano" en el backend pero el front-end lo perdió.

**Agravantes:**

- Existe el endpoint `mfaResend` definido en `constants.ts:43` (`/api/v1/auth/mfa/resend`), **pero no se usa en ninguna parte** del front-end: no hay botón de "reenviar código" en `MfaVerification.tsx`.

**Sugerencias de solución:**

1. **Persistir la sesión MFA pendiente** en `sessionStorage` al recibirla (guardar `{ sessionId, message }`) y leerla al montar `ManagementLoginPage` para restaurar el paso del código tras un recargo.
2. **Añadir un botón "Reenviar código"** en `MfaVerification` que use el endpoint `API_ENDPOINTS.auth.mfaResend` con el `sessionId`, de modo que aunque la sesión siga viva pueda pedirse un código nuevo.
3. Alternativa (menor): marcar el `sessionId` con su `expiresIn` y mostrar mensajes claros si caducó.

---

### 2.2 Caso 2: tras iniciar sesión correctamente, recargar el portal vuelve al login

**Comportamiento reportado:**

1. Se completa el login (credenciales + MFA).
2. Se ingresa al portal (`/management` o `/portal`).
3. Al recargar la página, se vuelve al login: la sesión se pierde.

**Causa raíz:**

- El `accessToken` devuelto por `verifyMfa` (`auth.service.ts:36-42`) se guarda **únicamente en el store de Zustand en memoria**. En `MfaVerification.tsx` línea 29:
  ```tsx
  setAuth(user, token)
  ```
  y `useAuthStore.ts` usa solo el middleware `devtools`; **no hay `persist`** ni `localStorage`/`sessionStorage`. Al recargar, el `token` desaparece.
- El interceptor de Axios toma el token del store en memoria (`axios.ts:32-38`) y lo envía como `Authorization: Bearer`. Como el store queda vacío tras el recargo, las siguientes peticiones van **sin token**.
- La recuperación de sesión se delega a `SessionRestorer` (`SessionRestorer.tsx`), que llama a `getCurrentUser()` → `GET /api/v1/users/me` con `withCredentials: true` (`axios.ts:22`), contando con una **cookie HttpOnly de sesión** que debería haber emitido el backend al autenticar.
- Si el backend **no** emite de forma válida esa cookie de sesión (o el endpoint `/me` falla), `getCurrentUser()` atrapa el error y devuelve `null` (`auth.service.ts:48-56`), `SessionRestorer` llama a `clearAuth()` → estado `unauthenticated`, y `AuthGuard` redirige al login.
- Nota: los propios planes del proyecto (`plans/http-integration-api-client.md`) afirman que la autenticación primaria es por cookie y que el Bearer token es solo una vía secundaria del MFA; el comportamiento observado indica que esa cookie no se está generando/validando (o que `/me` no devuelve el usuario), por lo que la restauración falla.

**Agravantes:**

- En `MfaVerification.tsx` se hace una llamada doble: primero `setAuth({ id: '', role: 'ADMINISTRATOR' }, token)` con datos de usuario fijos/correctos (línea 29) y luego se reemplaza con `getCurrentUser()` (líneas 30-34). Si `/me` fallara, se navega igualmente, pero con un usuario dudoso.
- `getCurrentUser` **oculta** el error real al devolver `null`, dificultando diagnosticar por qué no se restaura la sesión.

**Sugerencias de solución:**

1. **Confirmar que el backend emite una cookie de sesión HttpOnly** en `POST /login` y en `POST /mfa/verify` (o un `refresh token` en cookie) y que `GET /users/me` la acepta. Es la vía segura y recomendada por los planes.
2. Si la cookie no es viable de momento, **persistir el token en `sessionStorage`** (nunca `localStorage`, según la decisión de seguridad documentada en `plans/session-management-authentication-context.md`) y restaurarlo en el store al cargar antes de llamar a `/me`.
3. **Mejorar `SessionRestorer`**: exponer/loggear el error real de `getCurrentUser` (para poder distinguir "no hay sesión" de "el servidor falló"), y considerar reintentos.
4. **Corregir `MfaVerification`**: usar el `user` real de `/me` de una sola vez y no establecer un usuario provisional hardcodeado.
