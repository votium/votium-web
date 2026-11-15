# Tarea 243 — Corregir la persistencia de sesión en el portal de votantes

> Etapa de **investigación y planificación**. Este documento no autoriza ni contiene
> implementación. Cualquier cambio de código queda pendiente de aprobación explícita.

---

## 1. Diagnóstico

### 1.1 Causa raíz

La causa principal es que **el cliente HTTP protegido dejó de enviar el JWT en la
cabecera `Authorization`**. El token del elector sí se persiste y se hidrata en el
store, pero ninguna petición lo adjunta; por tanto, al recargar, la revalidación de
sesión (`GET /api/v1/auth/electors/me`) viaja sin credencial y el backend responde
`401`. Ese `401` es interpretado por el interceptor global como una sesión inválida:
se limpia el store, se borra `sessionStorage` y se redirige a `/login`.

Evidencia concreta:

1. **El token se guarda correctamente.** `MfaVerification` ejecuta
   `setAuth(user, token)` tras el MFA (`MfaVerification.tsx:165-176`) y
   `useAuthStore.setAuth` persiste `{ user, token }` en `sessionStorage`
   (`useAuthStore.ts:34-46`; claves en `sessionStorage.ts:1-3`).
2. **El store hidrata la sesión al cargar el módulo.** `useAuthStore.ts:16-33`
   reconstruye `user`, `token` y `status: 'authenticated'` desde `sessionStorage`.
3. **Ya no existe interceptor de petición.** `src/shared/lib/api/axios.ts` solo
   configura el interceptor de respuesta (`axios.ts:56-69`). No hay ningún punto en
   `src/` que adjunte `Authorization: Bearer`; la única inyección existente es
   manual y opcional en los servicios de `/me`
   (`elector.service.ts:54-65`, `auth.service.ts:62-71`).
4. **La eliminación es reciente y explícita.** El commit
   `daac087` («refactor(shared): add public API client and cookie-based auth»)
   eliminó el interceptor de petición que leía el token del store. Antes de ese
   commit, `apiClient` sí hacía:
   `useAuthStore.getState().token → config.headers.Authorization`.
5. **La arquitectura documentada exige ese interceptor.**
   `docs/ARCHITECTURE.md:352` lo describe y
   `plans/http-integration-api-client.md` lo marca como implementado y
   obligatorio de preservar (líneas 34, 75-89, 210-212, 329, 393-399).
6. **La restauración no pasa el token explícitamente.**
   `SessionRestorer.tsx:20-40` lee la sesión almacenada, elige
   `electorGetCurrentUser` o `getCurrentUser` según el rol y llama a `restore()`
   **sin argumentos**. Ambos servicios aceptan un `token?`, pero no se usa.
   Por tanto, la restauración depende por completo del interceptor eliminado o de
   una cookie de sesión.
7. **El `401` de `/me` se convierte en logout global.** `AUTH_401_ENDPOINTS`
   (`axios.ts:9-16`) solo contiene `login`, `mfaVerify` y `mfaResend` de ambos
   portales; **no** contiene `auth.me` ni `electorAuth.me`. Al normalizar el `401`,
   `axios.ts:62-64` invoca `handleUnauthorized()` (`auth401.ts:7-18`), que limpia
   la sesión y hace `window.location.assign('/login')`. Así, un fallo de
   revalidación provocado por la ausencia de cabecera se transforma en un cierre
   de sesión forzado.

### 1.2 Secuencia exacta del fallo al pulsar F5 en `/portal`

1. El módulo del store se evalúa e hidrata `user`, `token` y
   `status: 'authenticated'` desde `sessionStorage`.
2. `App.tsx:8-11` monta `SessionRestorer`; mientras `ready === false` no se renderiza
   el router y se muestra «Cargando…» (`SessionRestorer.tsx:42-52`).
3. `SessionRestorer` detecta `role === 'ELECTOR'` (`USER_ROLES.ELECTOR`) y llama a
   `electorGetCurrentUser()` sin token.
4. La petición a `/api/v1/auth/electors/me` sale sin `Authorization` y sin cookie de
   elector, por lo que el backend responde `401`.
5. El interceptor de respuesta ve un `401` no excluido, llama a `handleUnauthorized()`:
   detecta `user`/`token` hidratados, ejecuta `clearAuth()` (que borra
   `AUTH_SESSION_KEY`) y redirige a `/login`.
6. `electorGetCurrentUser` captura el error y devuelve `null`; el store ya está
   limpio, por lo que `SessionRestorer` confirma `clearAuth()` y navega al login.

Resultado: el JWT podía seguir vigente, pero el usuario es expulsado igualmente.

### 1.3 Causa secundaria / amplificador

La lógica de restauración está diseñada para **no** cerrar sesión cuando `/me`
falla y aún existe token (`SessionRestorer.tsx:29-34`; decisión de
`plans/session-persistence-fix.md`). Sin embargo, el `401` de `/me` dispara la
redirección global **antes** de que esa lógica pueda decidir. Es decir, el
problema principal (falta de cabecera) queda enmascarado y amplificado por el
tratamiento global del `401` durante la restauración.

Además, `plans/tarea-166-autenticacion-elector.md:56` afirma que `/me` está
excluido de la redirección global mediante `AUTH_401_ENDPOINTS`, pero el array real
no lo incluye. Es una inconsistencia entre plan y código que conviene dejar
explícita, aunque **no es la causa raíz**.

---

## 2. Comparación entre portales

Ambos portales comparten prácticamente todo el código de autenticación:

| Aspecto | Portal de votantes (elector) | Portal de gestión |
| --- | --- | --- |
| Store | `useAuthStore` compartido | `useAuthStore` compartido |
| Persistencia | `sessionStorage[AUTH_SESSION_KEY]` | `sessionStorage[AUTH_SESSION_KEY]` |
| Restauración | `SessionRestorer` compartido | `SessionRestorer` compartido |
| Endpoint de `/me` | `/api/v1/auth/electors/me` | `/api/v1/auth/me` |
| Guard de layout | `ElectorLayout` + `AuthGuard([ELECTOR])` | `ManagementLayout` + `AuthGuard([ADMINISTRATOR, AUDITOR])` |
| Login/MFA | `ElectorLoginPage` | `ManagementLoginPage` |
| Cliente HTTP | `apiClient` compartido | `apiClient` compartido |
| Logout | `logout()` + `clearAuth()` + `roleLogin()` | idéntico |

Por tanto, **la diferencia funcional no está en la restauración ni en los guards**,
sino en el transporte de la credencial:

- El elector obtiene un `accessToken` JWT del MFA (`MfaVerifyResponseDTO.accessToken`,
  `auth.dto.ts:24-27`) y su contrato de `/me` es Bearer
  (`plans/tarea-166-autenticacion-elector.md:18`).
- El portal de gestión conserva la sesión tras F5 con el mismo `apiClient` y sin
  cabecera Bearer. La explicación compatible con el repositorio es que su sesión
  viaja en una **cookie HttpOnly** enviada por `withCredentials: true`
  (`axios.ts:30-38`), tal como asume `plans/http-integration-api-client.md:136`.
  El backend no forma parte de `votium-web`, por lo que esta afirmación debe
  confirmarse (ver §8).

Conclusión comparativa: el código de gestión funciona porque no necesita que el
frontend adjunte el token; el de votantes sí lo necesita porque su contrato es
Bearer. El commit `daac087` conservó el soporte de cookies pero retiró el de Bearer,
rompiendo solo el segundo caso.

---

## 3. Estado actual por aspecto investigado

### 3.1 Almacenamiento de credenciales

- `sessionStorage` centralizado en `src/shared/lib/sessionStorage.ts`.
- Claves: `votium.auth` (`user` + `token`) y las dos claves de MFA pendiente
  (`votium.mfa`, `votium.elector.mfa`).
- El token nunca se guarda en `localStorage` ni mediante el middleware `persist`.
- No existe ningún código que lea o escriba cookies de autenticación: si existen,
  las gestiona el backend.

### 3.2 Inicialización y recuperación

- El estado inicial **no** es siempre `unknown`: si hay sesión almacenada, arranca
  como `authenticated` (`useAuthStore.ts:16-33`).
- `SessionRestorer` bloquea el render del router hasta terminar la revalidación
  (`App.tsx:8-11`, `SessionRestorer.tsx:42-52`), evitando parpadeos y redirecciones
  prematuras de los guards.
- La recuperación se delega a los servicios `/me`, que capturan cualquier error y
  devuelven `null` (`elector.service.ts:54-65`, `auth.service.ts:62-71`).

### 3.3 Validación del JWT

- **No hay decodificación ni comprobación local de `exp`**. La vigencia la valida el
  backend y se manifiesta como `401`.
- `expiresIn` del verify se recibe pero no se persiste ni se usa para auto-logout;
  solo se usa el TTL del **código MFA** (`expiresAt` en `MfaPending`).
- No hay mecanismo de refresh token implementado en el frontend.
- El cierre por expiración depende del interceptor global de `401`.

### 3.4 Estados de carga

- `AuthStatus` distingue `unknown`, `authenticated` y `unauthenticated`
  (`auth.types.ts:10`).
- `AuthGuard`, `PublicOnlyGuard` y `RoleGuard` muestran un fallback de carga con
  `status === 'unknown'` (`AuthGuard.tsx:41-43, 69-71`; `RoleGuard.tsx:43-45`).
- El estado «verificando sesión» se representa con `ready: boolean` local en
  `SessionRestorer`, no con el store.

### 3.5 Rutas protegidas

- `/portal` se protege en `ElectorLayout` mediante
  `AuthGuard allowedRoles={[ELECTOR]}` (`ElectorLayout.tsx:31-33`), registrado en
  `routes/index.tsx:204-235`.
- `/management` usa el mismo patrón con `ADMINISTRATOR`/`AUDITOR`
  (`ManagementLayout.tsx:28-30`, `routes/index.tsx:236-339`).
- Mientras `SessionRestorer` no termina, los guards ni siquiera se montan; el
  riesgo real de redirección prematura proviene del interceptor global de `401`,
  no de los guards.

---

## 4. Propuesta de solución

### 4.1 Recomendación principal

**Restaurar el interceptor de petición en `apiClient`** para que lea
`useAuthStore.getState().token` y adjunte `Authorization: Bearer <token>` cuando
exista. Es el mecanismo ya documentado (`docs/ARCHITECTURE.md:352`,
`plans/http-integration-api-client.md`), el que existía antes de `daac087` y el que
respeta la decisión de almacenamiento vigente (`sessionStorage`).

Características de la propuesta:

- Se aplica solo a `apiClient` (endpoints protegidos). `publicApiClient` permanece
  sin `Authorization` ni credenciales, como ya está.
- Se mantiene `withCredentials: true`, de modo que la cookie HttpOnly del portal de
  gestión sigue funcionando igual.
- No se crea un cliente nuevo, no se duplica lógica y no se introduce otra clave de
  almacenamiento.
- No se modifica el flujo de login, MFA, logout ni los guards.

### 4.2 Refuerzo recomendado en la restauración

En `SessionRestorer`, pasar explícitamente el `token` almacenado a la función de
restauración (`electorGetCurrentUser(token)` / `getCurrentUser(token)`), ya que
ambos servicios admiten ese parámetro. Aunque el interceptor lo haría innecesario,
esto hace la restauración independiente del orden de configuración de interceptores
y deja explícita la credencial usada en la revalidación.

### 4.3 Tratamiento del `401` durante la restauración

**No se recomienda** añadir `/me` a `AUTH_401_ENDPOINTS` sin más. Una vez enviada la
cabecera correctamente:

- `401` en `/me` significa token inválido o expirado → el logout global actual es el
  comportamiento deseado.
- Errores de red o `5xx` no producen `401`; `SessionRestorer` conserva la sesión
  hidratada cuando existe token, manteniendo la decisión previa de no cerrar sesión
  por un fallo transitorio.

Si se optara por excluir `/me`, habría que cambiar además la lógica de
`SessionRestorer` para distinguir «sin sesión» de «error de red», algo que hoy los
servicios no exponen (capturan todo y devuelven `null`). Eso ampliaría el alcance
sin necesidad.

### 4.4 Alternativas descartadas

| Alternativa | Motivo para descartarla |
| --- | --- |
| Pasar el token solo en `SessionRestorer` | Arregla la restauración, pero el resto del portal (historial, elecciones, votación) seguiría sin `Authorization`. |
| Mover el elector a cookies exclusivamente | Depende del backend y del contrato actual (Bearer); no es un cambio de frontend. |
| Guardar el token en `localStorage` o usar `persist` | Contradice la decisión de seguridad vigente y amplía la exposición a XSS. |
| Crear un cliente Axios exclusivo para elector | Duplica la cadena de interceptores y rompe la arquitectura de cliente único. |
| Validar `exp` en el frontend | No existe hoy y no es necesario para corregir el fallo; el backend ya valida. |

---

## 5. Archivos afectados

| Archivo | Responsabilidad / cambio esperado |
| --- | --- |
| `src/shared/lib/api/axios.ts` | **Cambio principal.** Reincorporar el interceptor de petición que adjunta el Bearer desde `useAuthStore`. Mantener `withCredentials` y el interceptor de respuesta actual. |
| `src/shared/components/auth/SessionRestorer.tsx` | **Cambio de refuerzo.** Pasar el token almacenado a los servicios de restauración y revisar que la decisión sobre `null` siga siendo coherente. |
| `src/modules/auth/services/elector.service.ts` | Sin cambios funcionales: ya acepta `token?` y construye la cabecera manualmente. Se usará desde `SessionRestorer`. |
| `src/modules/auth/services/auth.service.ts` | Sin cambios: mismo caso que el servicio de elector. |
| `src/shared/stores/useAuthStore.ts` | Sin cambios: hidratación y persistencia ya son correctas. |
| `src/shared/lib/sessionStorage.ts` | Sin cambios. |
| `src/shared/lib/api/auth401.ts` | Revisar, pero previsiblemente sin cambios: el logout global sigue siendo válido para `401` reales. |
| `src/shared/config/constants.ts` | Sin cambios, salvo que se decida modificar `AUTH_401_ENDPOINTS` (no recomendado, §4.3). |
| `src/shared/components/auth/AuthGuard.tsx`, layouts y `src/routes/index.tsx` | Sin cambios: la protección y el bloqueo por `SessionRestorer` ya son correctos. |
| `docs/ARCHITECTURE.md`, `plans/http-integration-api-client.md` | Ya describen el interceptor; no requieren modificación para la corrección. |

No se prevé crear archivos nuevos ni instalar dependencias.

---

## 6. Flujo esperado tras la corrección

### 6.1 Recarga con JWT vigente

1. Se hidrata `useAuthStore` desde `sessionStorage`.
2. `SessionRestorer` muestra la pantalla de carga.
3. La revalidación a `/me` sale con `Authorization: Bearer <token>` (o cookie, si el
   backend también la emite).
4. Respuesta `200` → `setAuth(user, token)` y `ready = true`.
5. El router se monta con `status: 'authenticated'`; `AuthGuard` permite `/portal`.
6. No hay redirección a `/login` ni parpadeo de pantallas públicas.

### 6.2 Recarga con JWT expirado o inválido

1. `/me` responde `401` con la cabecera ya enviada.
2. `handleUnauthorized()` limpia el store y `sessionStorage` y redirige a `/login`.
3. `SessionRestorer` no revive la sesión porque el token ya fue eliminado.
4. Comportamiento de cierre equivalente al actual, pero ahora por una causa real.

### 6.3 Credenciales ausentes

1. No hay sesión en `sessionStorage`; el store arranca `unknown` y sin token.
2. `/me` responde `401` sin usuario/token en el store; `handleUnauthorized` limpia
   sin redirigir (no hay rol para elegir destino).
3. `SessionRestorer` queda `ready`; `AuthGuard` redirige a `/login` con
   `<Navigate>`.

### 6.4 Logout manual

1. `logout()` + `clearAuth()` eliminan `AUTH_SESSION_KEY` y el estado en memoria.
2. Redirección al login del rol.
3. Al recargar no hay credenciales que restaurar; la sesión cerrada no reaparece.

### 6.5 Error de red o `5xx` durante la restauración

1. La petición no devuelve `401`; no se dispara `handleUnauthorized`.
2. El servicio devuelve `null`, pero como existe token, `SessionRestorer` conserva
   la sesión hidratada y termina la carga.
3. Las siguientes peticiones fallarán mientras el backend no responda, sin cerrar
   la sesión por un fallo transitorio (comportamiento actual preservado).

---

## 7. Casos de borde

| Escenario | Comportamiento esperado |
| --- | --- |
| JWT vigente al recargar | Sesión restaurada; permanece en `/portal`; no aparece `/login`. |
| JWT expirado | `401` real → `clearAuth` + redirección al login del elector. |
| Inicialización en curso | Solo pantalla de carga; guards sin evaluar; sin redirecciones. |
| Sesión válida | No debe mostrarse temporalmente una pantalla de usuario no autenticado. |
| Cierre de sesión manual | `sessionStorage` limpio; recargar no recupera la sesión cerrada. |
| Sin credenciales | `AuthGuard` redirige a `/login`; no se conserva estado autenticado. |
| Token corrupto o `user` incompleto en `sessionStorage` | La hidratación no debe considerarse sesión válida; la revalidación/guard resuelven el estado no autenticado. |
| Error de red/`5xx` en `/me` | Se conserva la sesión hidratada; no hay logout por fallo transitorio. |
| MFA pendiente tras recarga | Sigue funcionando mediante `ELECTOR_MFA_SESSION_KEY`; no se ve afectado por este cambio. |
| Rol distinto al del portal | `AuthGuard` redirige según `redirectTo`/`roleLogin`; sin cambios. |
| Recarga en `/management` | Debe seguir funcionando por cookie y/o Bearer; sin regresión. |

---

## 8. Riesgos y consideraciones de seguridad

1. **Cabecera Bearer también en gestión.** Al restaurar el interceptor global,
   `apiClient` enviará `Authorization` también en las peticiones de gestión. Es
   coherente con la arquitectura documentada y con el token que el propio MFA de
   gestión ya guarda, pero debe confirmarse que el backend tolera la convivencia de
   cookie + cabecera (ver §9).
2. **Exposición del token.** No cambia el almacenamiento: sigue en `sessionStorage`,
   con el riesgo XSS ya aceptado. El cambio no debe añadir logs del token ni
   incluirlo en mensajes de error.
3. **CORS / preflight.** El backend debe permitir la cabecera `Authorization` en
   CORS. Si ya funcionaba antes de `daac087`, la configuración debería seguir siendo
   válida; conviene verificarlo en el entorno real.
4. **CSRF.** El uso de Bearer no introduce CSRF; la cookie HttpOnly de gestión sigue
   dependiendo de las protecciones del backend (SameSite/CSRF).
5. **Redirección dura durante la restauración.** `handleUnauthorized` usa
   `window.location.assign`; con la cabecera restaurada solo se dispara ante `401`
   genuinos, por lo que el efecto es el logout correcto y no una carrera indebida.
6. **Doble tratamiento de errores.** Si en el futuro se añaden reintentos o refresh,
   habrá que revisar la interacción entre `SessionRestorer`, los servicios que
   devuelven `null` y `auth401.ts`.
7. **Diagnóstico engañoso.** Los servicios `/me` capturan cualquier error y lo
   convierten en `null`. Para depurar conviene no asumir que `null` siempre significa
   «sin sesión»; puede ser red, `5xx` o `401`.

---

## 9. Dependencias y dudas pendientes de confirmación

1. **Transporte real del elector en el backend.** El repositorio no contiene backend.
   El contrato documentado indica `Authorization: Bearer <token>` para
   `/api/v1/auth/electors/me` (`plans/tarea-166-autenticacion-elector.md:18`) y el
   MFA devuelve `accessToken`; no hay evidencia de cookie de elector. Confirmar si el
   backend emite además una cookie HttpOnly en el verify del elector y, si existe,
   por qué no se envía en `/me` (path, dominio, SameSite).
2. **Compatibilidad de gestión con Bearer.** Confirmar que `/api/v1/auth/me` y el
   resto de endpoints de gestión aceptan una cabecera `Authorization` válida junto a
   la cookie, o que la ignoran sin efectos secundarios.
3. **TTL y refresh.** Confirmar que no existe refresh token y que el comportamiento
   esperado al expirar es volver a iniciar sesión (el `expiresIn` del verify no se
   usa hoy).
4. **Fallos transitorios.** Confirmar que se desea mantener la sesión cuando `/me`
   falla por red/`5xx` y existe token, en lugar de cerrar sesión.
5. **Alcance de `AUTH_401_ENDPOINTS`.** Se recomienda no excluir `/me` de la
   redirección global. Si el equipo prefiere que `SessionRestorer` decida, habría que
   definir cómo distinguir `401` de error de red en los servicios.
6. **Verificación manual posterior (al implementar):** recarga con token vigente en
   `/portal` sin volver a `/login`; recarga con token expirado → logout; recarga en
   `/management` sin regresión; logout manual irrecuperable; en DevTools, la petición
   a `/me` debe mostrar `Authorization: Bearer`.

---

## 10. Resumen de la corrección propuesta

- **Causa raíz:** el interceptor que inyectaba el JWT fue eliminado en `daac087`; la
  restauración del elector llama a `/me` sin credencial y su `401` dispara un logout
  global.
- **Solución:** restaurar la inyección de `Authorization: Bearer` en `apiClient`
  desde el store, manteniendo cookies y el resto del flujo intactos; opcionalmente,
  pasar el token explícito en `SessionRestorer`.
- **Alcance:** mínimo, reutiliza el almacenamiento, el store, los guards y el
  interceptor ya documentados. Sin archivos nuevos ni dependencias.
- **Pendiente:** confirmar con backend el transporte exacto de cada portal y la
  convivencia cookie + Bearer antes de implementar.
