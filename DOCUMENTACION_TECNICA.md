# Documentación técnica — votium-web

> Documento para desarrolladores que llegan nuevos al proyecto. Todo lo descrito aquí sale del código del repositorio. Los puntos que no se pueden deducir del código están marcados como **⚠️ Pendiente**.

---

## 1. Resumen

`votium-web` es el cliente web (SPA) de **Votium**, una plataforma de votación electrónica. Tiene dos portales:

| Portal | Usuarios | Prefijo de ruta | Qué permite |
| --- | --- | --- | --- |
| **Portal del elector** | Rol `ELECTOR` | `/portal` | Ver sus elecciones, votar (voto anónimo con firma ciega RSA), consultar historial, resultados, guía de votación y descargar certificados de participación. |
| **Portal de gestión** | Roles `ADMINISTRATOR` y `AUDITOR` | `/management` | Dashboard, gestión de elecciones (wizard, padrón electoral, ciclo de vida, resultados, reportes), candidatos, electores (incluida carga masiva por CSV), logs de actividad y configuración de usuarios y auditores (solo administrador). |

La aplicación consume una **API REST versionada** (`/api/v1/...`) cuya URL base se configura con `VITE_API_URL` (por defecto `http://localhost:3000` en `.env.example`). Los endpoints están centralizados en `src/shared/config/constants.ts` (`API_ENDPOINTS`).

> ⚠️ Pendiente: nombre y URL del repositorio del backend, y la documentación de su contrato (OpenAPI/Swagger), no están referenciados en este repositorio.

---

## 2. Stack

Versiones tomadas de `package.json`.

| Área | Tecnología | Versión |
| --- | --- | --- |
| Framework UI | React (+ React Compiler vía `babel-plugin-react-compiler`) | 19.2.8 |
| Lenguaje | TypeScript (modo estricto) | 6.0.2 |
| Bundler / dev server | Vite (con `@vitejs/plugin-react` y `@rolldown/plugin-babel`) | 8.2.2 |
| Enrutado | react-router-dom (`createBrowserRouter`) | 7.18.3 |
| Estado global | Zustand (con middleware `devtools`) | 5.0.15 |
| Cliente HTTP | Axios | 1.20.0 |
| Formularios | react-hook-form + `@hookform/resolvers` | 7.87.0 / 5.9.1 |
| Validación | Zod | 4.5.4 |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`) | 4.3.3 |
| Tipografía | `@fontsource/inter` (self-hosted) | 5.3.0 |
| Iconos | lucide-react | 1.40.0 |
| Notificaciones | sonner | 2.0.8 |
| Gráficas | plotly.js-basic-dist-min | ^4.3.0 |
| CSV | papaparse | ^5.7.0 |
| Exportación Excel | write-excel-file | 4.1.1 |
| Criptografía de voto | `@cloudflare/blindrsa-ts` (firmas ciegas RSA) | 0.4.6 |
| Lint | ESLint 9 + typescript-eslint + react-hooks + react-refresh + jsx-a11y | 9.39.5 |
| Formato | Prettier + `prettier-plugin-tailwindcss` | 3.9.6 |

**Librería de UI:** no se usa una librería externa; hay un kit propio en `src/shared/components/ui/`.

> Nota: `docs/ARCHITECTURE.md` menciona TanStack Query y Jest como "stack objetivo", pero **no están instalados**.

---

## 3. Requisitos previos

- **Node.js 24** (CI usa `24.14.1` en `.github/workflows/ci.yaml`; el `Dockerfile` usa `node:24-alpine`). No hay `.nvmrc`.
- **npm** (hay `package-lock.json`; el CI usa `npm ci`).
- **API de Votium** corriendo, local (por defecto `http://localhost:3000`) o remota, con **CORS habilitado para el origen del front y credenciales** (el cliente usa `withCredentials: true`).
- Navegador moderno con **Web Crypto API** (necesaria para la firma ciega del voto; requiere contexto seguro: `https` o `localhost`).

---

## 4. Instalación y ejecución local

```bash
git clone <URL_DEL_REPOSITORIO> votium-web
cd votium-web
npm ci
cp .env.example .env
npm run dev
```

Vite levanta el servidor en `http://localhost:5173` (puerto por defecto de Vite; no está sobrescrito en `vite.config.ts`).

### Apuntar a la API local o remota

Edita `.env` y reinicia `npm run dev` (Vite solo lee las variables al arrancar):

```bash
# API local
VITE_API_URL=http://localhost:3000

# API de un entorno remoto (ejemplo)
VITE_API_URL=https://api.ejemplo-votium.com
```

No hay proxy configurado en Vite: las peticiones van directo a `VITE_API_URL`, por lo que la API debe aceptar CORS con credenciales para `http://localhost:5173`.

### Otros scripts

```bash
npm run build          # tsc -b && vite build → dist/
npm run preview        # sirve dist/ localmente
npm run lint           # eslint .
npm run format         # prettier --write .
npm run format:check   # prettier --check .
```

### Ejecutar con Docker

```bash
docker build \
  --build-arg VITE_API_URL=http://localhost:3000 \
  --build-arg VITE_ELECTOR_REGULATION_URL=https://ejemplo.com/reglamento.pdf \
  --build-arg VITE_ELECTOR_DIRECT_LOGIN=false \
  -t votium-web .
docker run --rm -p 8080:8080 votium-web
```

---

## 5. Variables de entorno

Definidas en `src/shared/config/env.d.ts` y leídas en `src/shared/config/env.config.ts`. **Todas las `VITE_*` se incrustan en el bundle en tiempo de build y quedan expuestas en el cliente**: nunca pongas secretos en ellas.

| Variable | Descripción | Obligatoria | Ejemplo | Expuesta en cliente |
| --- | --- | --- | --- | --- |
| `VITE_API_URL` | URL base de la API (`baseURL` de Axios). Si falta, en dev se emite un `console.warn`. | Sí | `http://localhost:3000` | Sí |
| `VITE_ELECTOR_REGULATION_URL` | Enlace al reglamento electoral mostrado al elector. | Sí en CI/release (el job falla si no existe) | `https://ejemplo.com/reglamento.pdf` | Sí |
| `VITE_ELECTOR_DIRECT_LOGIN` | Con `"true"`, el login de electores usa `/auth/electors/login-direct` (sin MFA). Requiere `ELECTOR_DIRECT_LOGIN_ENABLED=true` en el backend. **Nunca activar en producción.** | No (por defecto `false`) | `false` | Sí |
| `VITE_REFRESH_INTERVAL_MS` | Declarada y leída en `envConfig.refreshIntervalMs`. | No | `30000` | Sí |

> ⚠️ Pendiente: `VITE_REFRESH_INTERVAL_MS` se lee en `env.config.ts` pero **no se usa en ningún otro sitio**; falta confirmar su propósito o eliminarla. Además, el `.env` local de algunos desarrolladores puede contener `VITE_LAB_MODE`, que **no se lee en el código**.

Variables de GitHub (no secretos) usadas por el pipeline: `VITE_API_URL`, `VITE_ELECTOR_REGULATION_URL`, `VITE_ELECTOR_DIRECT_LOGIN`, `AWS_ROLE_ARN`, `AWS_REGION`, `ECR_REPOSITORY`.

---

## 6. Estructura del repositorio

```
votium-web/
├── .github/workflows/ci.yaml   # CI (format, lint, build) y release (imagen Docker → ECR)
├── docs/
│   ├── ARCHITECTURE.md         # Reglas de arquitectura (en inglés)
│   └── DESIGN_SYSTEM.md        # Sistema de diseño (colores, tipografía, componentes)
├── plans/                      # Planes de implementación por tarea (tarea-XXX-*.md)
├── review/                     # Revisiones de código
├── public/                     # Estáticos servidos tal cual (logos .webp)
├── Dockerfile                  # Build multi-stage: Node 24 → nginx-unprivileged
├── nginx.conf                  # SPA fallback, caché de /assets, /healthz
├── index.html                  # HTML raíz de Vite
├── vite.config.ts              # Plugins y alias '@' → src
├── eslint.config.js / prettier.config.js
└── src/
    ├── main.tsx                # Punto de entrada (StrictMode)
    ├── App.tsx                 # SessionRestorer + RouterProvider + Toaster
    ├── index.css               # Tokens de diseño (@theme de Tailwind v4)
    ├── routes/                 # Definición del router y helpers de lazy loading
    ├── pages/                  # Páginas (composición, sin lógica de negocio)
    │   ├── auth/               # Logins y recuperación de contraseña
    │   ├── elector/            # Portal del elector
    │   ├── management/         # Portal de gestión (+ settings/)
    │   ├── error/              # 404 y error boundary
    │   └── dev/                # Showcase de componentes y tokens
    ├── modules/                # Features de negocio
    │   ├── auth/  candidates/  dashboard/  elections/  electors/
    │   ├── logs/  reports/  settings/  users/
    │   ├── voting/             # Flujo de voto anónimo, certificados
    │   └── voting-guide/       # Contenido estático de la guía
    └── shared/
        ├── components/         # ui/ (kit), layouts/, auth/ (guards)
        ├── config/             # constants.ts, env.config.ts
        ├── hooks/              # useAuth, useAsyncAction, useFocusTrap, ...
        ├── lib/api/            # Clientes Axios, normalización de errores, 401
        ├── lib/sessionStorage.ts
        ├── stores/             # useAuthStore (Zustand)
        ├── types/  utils/
```

Cada módulo en `src/modules/<feature>/` sigue la misma estructura interna:

| Carpeta | Responsabilidad |
| --- | --- |
| `services/` | Llamadas HTTP (usan `apiClient` / `publicApiClient`). |
| `types/` | `*.dto.ts` (forma de la API) y `*.types.ts` (modelo de dominio del front). |
| `mappers/` | Conversión DTO ↔ modelo de dominio. |
| `hooks/` | Carga de datos y estado local de la feature. |
| `schemas/` | Esquemas Zod de formularios. |
| `components/` | Componentes específicos de la feature. |
| `index.ts` | API pública del módulo (barrel). |

---

## 7. Arquitectura

Organización **por features** (`src/modules`) más una capa `shared` transversal y una capa `pages` de composición. Patrones usados:

- **Service → Mapper → Hook → Component**: los componentes nunca consumen DTOs directamente.
- **Barrels** (`index.ts`) por módulo.
- **Guards de ruta** como componentes (`AuthGuard`, `RoleGuard`, `PublicOnlyGuard`).
- **Normalización centralizada de errores** (`ApiError`) en el interceptor de Axios.
- **Lazy loading** de todas las páginas.
- **Estado global mínimo** con Zustand (sesión y fase del voto).

```mermaid
flowchart TD
    main[main.tsx] --> App[App.tsx]
    App --> SR[SessionRestorer]
    SR --> Router[RouterProvider<br/>src/routes/index.tsx]
    App --> VRR[VoteReportRecovery]
    App --> Toaster[VotiumToaster - sonner]

    Router --> Guards[Guards<br/>AuthGuard / RoleGuard / PublicOnlyGuard]
    Guards --> Layouts[ElectorLayout / ManagementLayout]
    Layouts --> Pages[src/pages/*]
    Pages --> Modules[src/modules/*<br/>components + hooks]
    Modules --> Services[services/*]
    Services --> Mappers[mappers/*]
    Services --> Api[shared/lib/api<br/>apiClient / publicApiClient]
    Api -->|HTTP + cookies| Backend[(API Votium /api/v1)]

    Modules --> Stores[Zustand<br/>useAuthStore / useVoteFlowStore]
    Stores --> Storage[(sessionStorage / localStorage)]
    Modules --> UI[shared/components/ui]
```

---

## 8. Rutas y navegación

Definidas en `src/routes/index.tsx`, con las constantes en `ROUTES` (`src/shared/config/constants.ts`).

| Ruta | Página / componente | Acceso | Roles |
| --- | --- | --- | --- |
| `/` | `RootRedirect` → `/login` | Pública | — |
| `/login` | `pages/auth/ElectorLoginPage.tsx` | Solo no autenticados (`PublicOnlyGuard`) | — |
| `/login/recover` | `pages/auth/ElectorRecoverPage.tsx` | Solo no autenticados | — |
| `/management/login` | `pages/auth/ManagementLoginPage.tsx` | Solo no autenticados | — |
| `/management/login/recover` | `pages/auth/ManagementRecoverPage.tsx` | Solo no autenticados | — |
| `/dev/design-tokens` | `pages/dev/DesignTokensPage.tsx` | **Pública (sin guard)** | — |
| `/dev/components` | `pages/dev/ComponentsShowcasePage.tsx` | **Pública (sin guard)** | — |
| `/portal` | `pages/elector/ElectorLandingPage.tsx` | Protegida (`ElectorLayout`) | ELECTOR |
| `/portal/elections/:id` | `pages/elector/ElectorElectionPage.tsx` | Protegida | ELECTOR |
| `/portal/elections/:electionId/vote` | `pages/elector/BallotPage.tsx` | Protegida | ELECTOR |
| `/portal/elections/:id/results` | `pages/elector/ElectorResultsPage.tsx` | Protegida | ELECTOR |
| `/portal/history` | `pages/elector/ElectorHistoryPage.tsx` | Protegida | ELECTOR |
| `/portal/certificates` | `pages/elector/ElectorCertificatesPage.tsx` | Protegida | ELECTOR |
| `/portal/guide` | `pages/elector/ElectorGuidePage.tsx` | Protegida | ELECTOR |
| `/portal/process` | `pages/elector/BallotPage.tsx` | Protegida | ELECTOR |
| `/management` | `pages/management/DashboardPage.tsx` | Protegida (`ManagementLayout`) | ADMINISTRATOR, AUDITOR |
| `/management/elections` | `ElectionsPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/elections/new` | `ElectionCreatePage.tsx` | Protegida | ADMINISTRATOR |
| `/management/elections/:id` | `ElectionShowPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/elections/:id/edit` | `ElectionEditPage.tsx` | Protegida | ADMINISTRATOR |
| `/management/elections/:id/electoral-roll` | `ElectionElectoralRollPage.tsx` | Protegida | ADMINISTRATOR |
| `/management/elections/:id/results` | `ElectionResultsPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/elections/:id/reports` | `ElectionReportsPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/candidates` | `CandidatesPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/candidates/:id` | `CandidateShowPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/electors` | `ElectorsPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/electors/:id` | `ElectorShowPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/electors/import` | `ElectorsImportPage.tsx` | Protegida | ADMINISTRATOR |
| `/management/logs` | `LogsPage.tsx` | Protegida | ADMINISTRATOR, AUDITOR |
| `/management/settings` | `SettingsLayout` → redirige a `/users` | Protegida (`RoleGuard`; auditor ve `SettingsAccessDenied`) | ADMINISTRATOR |
| `/management/settings/users` | `settings/SettingsUsersPage.tsx` | Protegida | ADMINISTRATOR |
| `/management/settings/auditors` | `settings/SettingsAuditorsPage.tsx` | Protegida | ADMINISTRATOR |
| `*` | `pages/error/NotFoundPage.tsx` | Pública | — |

Los menús laterales se definen en `src/shared/components/layouts/elector-nav.ts` y `management-nav.ts`.

```mermaid
flowchart LR
    Root["/"] --> L["/login"]
    L -->|ELECTOR| P["/portal"]
    ML["/management/login"] -->|ADMIN / AUDITOR| D["/management"]
    P --> PE["/portal/elections/:id"] --> V["/portal/elections/:id/vote"]
    PE --> PR["/portal/elections/:id/results"]
    P --> H["/portal/history"]
    P --> C["/portal/certificates"]
    P --> G["/portal/guide"]
    D --> E["/management/elections"] --> ES["/elections/:id"]
    E --> EN["/elections/new (ADMIN)"]
    ES --> EE["/:id/edit (ADMIN)"]
    ES --> ER["/:id/electoral-roll (ADMIN)"]
    ES --> RES["/:id/results"]
    ES --> REP["/:id/reports"]
    D --> CA["/management/candidates"]
    D --> EL["/management/electors"] --> EI["/electors/import (ADMIN)"]
    D --> LG["/management/logs"]
    D --> ST["/management/settings (ADMIN)"]
```

---

## 9. Gestión de estado

| Estado | Dónde | Persistencia |
| --- | --- | --- |
| Sesión (`user`, `token`, `status`: `unknown` / `authenticated` / `unauthenticated`) | `src/shared/stores/useAuthStore.ts` (Zustand + devtools) | `sessionStorage`, clave `votium.auth` |
| Sesión MFA pendiente | `src/modules/auth/components/MfaVerification.tsx` | `sessionStorage`, claves `votium.mfa` y `votium.elector.mfa` |
| Fase del flujo de voto | `src/modules/voting/stores/useVoteFlowStore.ts` | Memoria |
| Credencial de voto en curso (nullifier, mensaje cegado, firma) | `src/modules/voting/lib/vote-storage.ts` | `sessionStorage` (por usuario y elección) |
| Reportes "ya voté" pendientes | `src/modules/voting/lib/report-scheduler.ts` | `localStorage` |
| Borrador del wizard de elección | `src/modules/elections/hooks/useElectionWizardDraft.ts` | `sessionStorage` (sobrevive a una recarga) |

**Caché de datos del servidor:** no hay librería de caché (no se usa TanStack Query ni SWR). Cada hook carga con `useState` + `useEffect` (ver `src/modules/dashboard/hooks/useDashboardQuery.ts` y `src/modules/reports/hooks/useReportQuery.ts`), expone `reload()` para reintentar e ignora respuestas de componentes desmontados. La única optimización compartida es `deduplicateRequest` (`src/shared/lib/api/dedupe.ts`), que reutiliza una promesa en vuelo con la misma clave. **No hay invalidación ni caché entre pantallas**: cada navegación vuelve a pedir los datos.

---

## 10. Integración con la API

### Clientes HTTP (`src/shared/lib/api/axios.ts`)

| Cliente | `baseURL` | `withCredentials` | Uso |
| --- | --- | --- | --- |
| `apiClient` | `VITE_API_URL` | `true` (cookies HttpOnly) | Endpoints autenticados |
| `publicApiClient` | `VITE_API_URL` | `false` | Endpoints anónimos (papeleta y emisión del voto) |

Ambos tienen `timeout: 10_000` ms (la importación de electores usa `ELECTOR_IMPORT_TIMEOUT_MS = 120_000`).

### Interceptores

Solo hay interceptor de **respuesta** (no de petición):

1. Normaliza cualquier error con `normalizeError` (`src/shared/lib/api/normalize.ts`) a un `ApiError` con `type` (`network`, `timeout`, `canceled`, `business`, `http`), `status`, `code`, `fields` (errores de campo) y `message` seguro.
2. Si `status === 401` y la URL **no** es de login/MFA, llama a `handleUnauthorized()` (`src/shared/lib/api/auth401.ts`): limpia la sesión y hace `window.location.assign` al login del rol correspondiente.

Los mensajes del backend solo se muestran tal cual si el `code` está en `SAFE_ERROR_CODES` (`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `SESSION_EXPIRED`); en otro caso se usa un mensaje genérico por status. `src/shared/utils/apply-server-errors.ts` y `map-validation-errors.ts` vuelcan `fields` a los formularios.

### Tokens

- La autenticación de las peticiones se basa en **cookies HttpOnly** emitidas por el backend (`withCredentials: true`).
- El `accessToken` devuelto por `mfa/verify` o `login-direct` se guarda además en `sessionStorage` (`votium.auth`) y **solo se envía como `Authorization: Bearer` en `GET /auth/me` y `GET /auth/electors/me`** al restaurar la sesión.
- **Renovación:** no existe refresh token ni lógica de renovación en el cliente.
- **Expiración:** el primer 401 en un endpoint protegido borra la sesión y redirige al login.

> ⚠️ Pendiente: duración del token/cookie y política de expiración del backend.

### Endpoints consumidos por módulo

Prefijo común `/api/v1`.

| Módulo | Método y ruta |
| --- | --- |
| **auth (gestión)** | `POST /auth/login`, `POST /auth/mfa/verify`, `POST /auth/mfa/resend`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| **auth (electores)** | `POST /auth/electors/login`, `POST /auth/electors/login-direct`, `POST /auth/electors/mfa/verify`, `POST /auth/electors/mfa/resend`, `GET /auth/electors/me`, `POST /auth/electors/forgot-password`, `POST /auth/electors/reset-password` |
| **dashboard** | `GET /dashboard/summary`, `GET /dashboard/elections/status`, `GET /dashboard/elections/upcoming`, `GET /dashboard/activity/recent` |
| **elections** | `GET/POST /elections`, `GET /elections/:id`, actualización de `/elections/:id`, `POST /elections/:id/{start,close,publish,cancel,finalize}`, `GET /elections/:id/results`, `GET/POST /elections/:id/candidacies`, `DELETE /elections/:id/candidacies/:candidacyId` |
| **padrón electoral** | `GET/POST /elections/:id/electoral-roll`, `POST /elections/:id/electoral-roll/import`, `GET /elections/:id/electoral-roll/electors`, `DELETE /elections/:id/electoral-roll/electors/:electorId`, `GET /elections/:id/electoral-roll/template` |
| **candidates** | `GET/POST /candidates`, `GET/PATCH /candidates/:id`, `PATCH /candidates/:id/activate`, `/candidates/:id/deactivate` |
| **electors** | `GET /electors`, `GET/actualización /electors/:id`, `/electors/:id/activate`, `/electors/:id/deactivate`, `POST /electors/import`, `GET /electors/template/csv`, `GET /electors/:id/elections`, `POST /electors/:id/has-voted` |
| **elector (yo)** | `GET /electors/me/elections/upcoming`, `GET /electors/me/participation`, `GET /electors/me/elections`, `GET /electors/me/elections/:electionId/certificate`, `GET /electors/me/certificates` |
| **voting** | `GET /vote-processing/elections/:id/ballot` (público), `POST .../:id/signature`, `GET .../:id/signature/status`, `POST .../:id/votes` (público, anónimo), `POST .../:id/voted` |
| **reports** | `GET /reports/elections/:id/participation`, `GET /reports/elections/:id/participation/programs`, `GET /reports/elections/:id/lifecycle` |
| **logs** | `GET /logs` (también paginado para exportar a Excel) |
| **users** | `GET/POST /users`, `/users/:id` (edición y borrado), `/users/:id/activate`, `/users/:id/deactivate` |

> El verbo exacto de algunas acciones de activar/desactivar/editar no se lista arriba; consúltalo en el `services/*.ts` del módulo.

---

## 11. Autenticación en el cliente

### Login de gestión (siempre con MFA)

```mermaid
sequenceDiagram
    actor U as Admin/Auditor
    participant LP as ManagementLoginPage
    participant S as auth.service
    participant API
    participant St as useAuthStore
    U->>LP: email + contraseña (loginSchema)
    LP->>S: managementLogin()
    S->>API: POST /auth/login
    API-->>S: { mfaRequired, sessionId, expiresIn }
    S-->>LP: MfaPending (guardado en sessionStorage votium.mfa)
    U->>LP: código de 6 dígitos (MfaVerification)
    LP->>API: POST /auth/mfa/verify
    API-->>LP: accessToken (+ cookie HttpOnly)
    LP->>API: GET /auth/me (Bearer)
    LP->>St: setAuth(user, token)
    LP-->>U: navigate(/management)
```

- Código MFA de 6 dígitos, TTL de 5 min y reenvío con espera de 3 min (`MFA_*` en `constants.ts`).
- **Login de electores**: igual, contra `/auth/electors/*`. Si `VITE_ELECTOR_DIRECT_LOGIN=true`, usa `POST /auth/electors/login-direct` y no pide código (`src/pages/auth/ElectorLoginPage.tsx`).
- **Recuperación de contraseña**: `PasswordRecoveryFlow.tsx` (pedir código → código de 6 dígitos con TTL de 15 min → nueva contraseña).

### Restauración de sesión

`SessionRestorer` (`src/shared/components/auth/SessionRestorer.tsx`) envuelve toda la app. Al cargar, lee `votium.auth` y llama a `/auth/me` o `/auth/electors/me` según el rol guardado o la ruta actual. Mientras tanto muestra "Cargando…".

### Guards

| Guard | Comportamiento |
| --- | --- |
| `AuthGuard` | Sin sesión o rol no permitido → `Navigate` a `redirectTo`. Usado por los layouts y por rutas solo de administrador. |
| `RoleGuard` | Sin sesión → redirige; rol no permitido → renderiza `deniedFallback` (usado en `/management/settings`). |
| `PublicOnlyGuard` | Si ya hay sesión, redirige al inicio del rol (`roleHome`). |

### Logout

Desde los layouts: `POST /auth/logout` (errores ignorados) → `clearAuth()` → navegación al login del rol. La sesión vive en `sessionStorage`, por lo que **se pierde al cerrar la pestaña**.

---

## 12. Componentes

Kit propio en `src/shared/components/ui/` (exportado desde `index.ts`):

| Componente | Props clave | Uso |
| --- | --- | --- |
| `Button` | `variant`, `size` (`sm`/`md`/`lg`), `loading` | Toda la app |
| `DataTable` | `columns: DataTableColumn[]` (`id`, `header`, `cell`, `align`, `numeric`), `filters` (`search`/`select`/`date`), `selection`, `empty` | Tablas de elecciones, candidatos, electores, logs, usuarios, padrón |
| `Pagination` | página actual, total | Listados con `usePage` |
| `Modal` | `open`, `onOpenChange`, `title`, `size` (`sm`…`xl`/`auto`), `footer`, `closeOnEscape`, `closeOnBackdrop` | Formularios de candidato, elector, usuario, auditor; detalle de log |
| `ConfirmDialog` | Basado en `Modal` | Activar/desactivar, ciclo de vida de elección, voto |
| `Field`, `Input`, `PasswordInput`, `Textarea`, `Select`, `SearchableSelect`, `Checkbox`, `RadioGroup`, `DateTimeField`, `FileInput`, `FilterInput` | Integración con react-hook-form | Formularios |
| `Stepper`, `Tabs`, `Accordion`, `Timeline` | — | Wizard de elección, detalle de elector, guía, historial de estados |
| `Alert`, `Note`, `Badge`, `Card`, `EmptyState`, `Skeleton`, `Spinner`, `Progress`, `Tooltip` | — | Feedback y estructura |
| `VotiumToaster` + `notify` | Wrapper de sonner | Notificaciones globales |

Otros compartidos: layouts (`ElectorLayout`, `ManagementLayout`, `ManagementSidebar`, drawers, `UserMenu`), `PageHeader`, `SkipLink`, `AppLogo`, `AuthShell` (contenedor de las pantallas de login). Hay un catálogo visual en `/dev/components`.

---

## 13. Formularios y validaciones

**react-hook-form + Zod** (`zodResolver`). Esquemas en `src/modules/*/schemas/`:

| Esquema | Reglas importantes |
| --- | --- |
| `auth/schemas/login.schema.ts` | Email obligatorio y válido; contraseña obligatoria. |
| `auth/schemas/mfa.schema.ts` | Código de 6 dígitos. |
| `auth/schemas/reset-password.schema.ts` | Mínimo 8 caracteres, una minúscula, una mayúscula y un número; confirmación igual (`superRefine`). |
| `elections/schemas/election-basic-info.schema.ts` | Nombre y descripción obligatorios con longitud máxima; fecha y hora de inicio/fin con formato validado por regex; coherencia entre fechas (`superRefine`). |
| `candidates/schemas/candidate-form.schema.ts` | Nombre, apellido, email y teléfono obligatorios; datos del acompañante (nombre y apellido) obligatorios. |
| `electors/schemas/elector-form.schema.ts` | Nombre, apellido y email; campos con formato por regex. |
| `users/schemas/user-form.schema.ts` | Datos de administrador/auditor y política de contraseña. |

**Carga masiva de electores (CSV)**: validación en el cliente con papaparse (`src/modules/electors/services/csv-validator.ts`). Columnas obligatorias: `firstName`, `lastName`, `studentCode`, `programCode`, `email`. Tamaño máximo 5 MB.

Los errores de validación del backend (`fields`) se aplican a los campos con `apply-server-errors.ts`.

---

## 14. Estilos y diseño

- **Tailwind CSS v4** con tokens en `src/index.css` mediante `@theme`. Referencia completa en `docs/DESIGN_SYSTEM.md`.
- **Colores**: escalas `primary` (azul marino, `primary-500 = #1e3a5f`), `accent` (terracota, `accent-500 = #c65d2e`) y `neutral`, más colores semánticos.
- **Tipografía**: Inter (`--font-sans`, `--font-heading`), servida desde `@fontsource/inter`.
- **Espaciado**: `--spacing-xs` (16px) a `--spacing-xl` (40px). **Radios**: 4 / 8 / 12px y `full`. **Sombras**: `sm`, `md`, `lg`. **Transiciones**: 150ms / 200ms.
- **Responsive**: breakpoints `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Mobile-first; en móvil la navegación pasa a drawers (`ElectorDrawer`, `ManagementDrawer`).
- `cn()` (`src/shared/utils/cn.ts`) para componer clases. Prettier ordena las clases de Tailwind.
- No hay tema oscuro.

---

## 15. Internacionalización y accesibilidad

**i18n:** no hay librería de internacionalización. Los textos de la UI están en español y escritos directamente en el código; algunos mensajes de error genéricos de `ERROR_MESSAGES` y de `normalize.ts` están en inglés.

**Accesibilidad** (ver `plans/accessibility-review-and-remediation.md`):

- `eslint-plugin-jsx-a11y` (config `recommended`) activo en CI.
- `SkipLink` en los layouts; `aria-current="page"` en la navegación (`isRouteActive`).
- `useFocusTrap` en modales y drawers, `useReducedMotion` para respetar `prefers-reduced-motion`.
- Estados de carga con `role="status"` y `aria-live="polite"`; anillo de foco con el token `--color-ring`.
- `index.html` declara `lang="en"` aunque la UI está en español (ver §22).

---

## 16. Flujos principales

### 16.1 Votar (elector)

Archivos clave: `src/pages/elector/BallotPage.tsx`, `src/modules/voting/hooks/useVote.ts`, `src/modules/voting/lib/vote-flow.ts`, `src/modules/voting/lib/blind-rsa.ts`.

1. El elector abre `/portal/elections/:id` y pulsa votar → `/portal/elections/:electionId/vote`.
2. `useBallot` pide la papeleta (`GET .../ballot`, cliente público) con la clave pública de firma.
3. El elector elige un candidato (`BallotSelection`) y confirma (`VoteConfirmationDialog`).
4. `runVote` ejecuta las fases (`PREPARING → SIGNING → WAITING → CASTING → DONE`):

```mermaid
sequenceDiagram
    participant UI as BallotPage / useVote
    participant VF as vote-flow.ts
    participant SS as sessionStorage
    participant API
    VF->>API: GET /vote-processing/elections/:id/ballot (público)
    VF->>VF: generar nullifier y cegar mensaje (blind RSA)
    VF->>SS: guardar sesión de voto (antes de firmar)
    VF->>API: POST .../signature { blindedMessage } (autenticado)
    API-->>VF: blindSignature
    VF->>VF: quitar el cegado → firma final
    VF->>VF: espera aleatoria de 20 a 90 s (desvincula identidad y voto)
    loop hasta 5 intentos, backoff exponencial en red/5xx
        VF->>API: POST .../votes { candidateId, nullifier, signature } (anónimo, sin cookies)
    end
    API-->>VF: txId (NULLIFIER_USED = ya aplicado)
    VF->>SS: borrar sesión de voto
    VF->>VF: encolar el reporte "ya voté" en localStorage
    VF->>API: POST .../voted (programado, autenticado)
```

5. Mientras se procesa, `VoteNavigationBlockedDialog` bloquea la navegación y el layout oculta el botón "Volver". `VoteReportRecovery` (montado en `App.tsx`) reintenta los reportes pendientes en próximas cargas.
6. `VoteSuccess` muestra la confirmación; el certificado de participación se descarga desde `/portal/certificates`.

### 16.2 Crear y lanzar una elección (administrador)

1. `/management/elections/new` → `ElectionWizard` con `ElectionWizardStepper`:
   - Paso 1 `ElectionBasicInfoStep`: nombre, descripción y fechas (Zod) → `POST /elections`.
   - Paso 2 `ElectionCandidaciesStep`: añadir o quitar candidaturas (`/elections/:id/candidacies`).
   - Paso 3 `ElectionElectoralRollStep`: padrón por CSV (`.../electoral-roll/import`) o selección manual (`ElectoralRollManualSelection`).
   - Paso 4 `ElectionSummaryStep`: resumen y confirmación.
2. Desde `/management/elections/:id`, `ElectionDetailActions` + `ElectionLifecycleConfirmDialog` llaman a `POST /elections/:id/{start|close|cancel|finalize|publish}`.
3. Tras finalizar: resultados (`/results`, gráfica Plotly) y reportes de participación y trazabilidad (`/reports`).

### 16.3 Carga masiva de electores (administrador)

`/management/electors/import` → `ElectorImportForm` (descarga de plantilla con `GET /electors/template/csv`) → validación local con papaparse → `POST /electors/import` (timeout de 120 s) → `ElectorImportProgress` / `ElectorImportResult` con las filas con error descargables (`import-download.ts`).

---

## 17. Testing

**No hay tests en el repositorio**: no existen archivos `*.test.*` ni `*.spec.*`, no hay runner instalado (Jest/Vitest) ni script `test` en `package.json`. `docs/ARCHITECTURE.md` planifica Jest + React Testing Library, pero no están implementados.

Las comprobaciones automáticas actuales son:

```bash
npm run format:check
npm run lint
npm run build   # incluye tsc -b (chequeo de tipos)
```

> ⚠️ Pendiente: estrategia de tests (unitarios, componentes, e2e).

---

## 18. Build y despliegue

**Build:** `npm run build` → `tsc -b && vite build` → `dist/`.

**Contenedor** (`Dockerfile`, multi-stage):
1. `deps`: `npm ci` en `node:24-alpine` (en la plataforma nativa del runner).
2. `build`: recibe `VITE_API_URL`, `VITE_ELECTOR_REGULATION_URL` y `VITE_ELECTOR_DIRECT_LOGIN` como `ARG` y ejecuta `npm run build`.
3. `runtime`: `nginxinc/nginx-unprivileged:stable-alpine`, puerto **8080**, usuario no root.

**nginx** (`nginx.conf`): fallback de SPA a `index.html`, `index.html` sin caché, `/assets/` con caché de 1 año `immutable`, gzip y health check `GET /healthz` (para ALB/ECS).

**CI/CD** (`.github/workflows/ci.yaml`):

```mermaid
flowchart LR
    PR[PR a main / develop] --> F[format] & Li[lint] & B[build]
    Tag[push tag vX.Y.Z] --> F2[format] & L2[lint] & B2[build]
    F2 & L2 & B2 --> DB[docker-build]
    DB --> V1{¿el tag está en main?}
    V1 -->|no| X[falla]
    V1 -->|sí| V2[valida variables VITE_*]
    V2 --> OIDC[AWS OIDC → ECR login]
    OIDC --> EX{¿la imagen ya existe?}
    EX -->|sí| Skip[omite]
    EX -->|no| Push[buildx linux/amd64 + arm64 → ECR :vX.Y.Z]
```

Para publicar una versión:

```bash
git checkout main && git pull
git tag v1.2.3
git push origin v1.2.3
```

**Entornos:** los valores `VITE_*` se toman de las *variables* de GitHub (`vars.*`).

> ⚠️ Pendiente: cómo se despliega la imagen de ECR (ECS, ALB u otro: `nginx.conf` sugiere ALB/ECS), qué entornos existen (staging/producción) y dónde se configura cada uno.
>
> ⚠️ Pendiente: procedimiento de rollback. Como las imágenes son inmutables y llevan como etiqueta su versión, lo previsible es volver a desplegar la etiqueta anterior en el orquestador, pero no está documentado en el repo.

---

## 19. Rendimiento

- **Code splitting / lazy loading:** todas las páginas se cargan con `React.lazy` (`src/routes/helpers/lazy.ts`) dentro de `Suspense` (`LazilyLoaded.tsx`).
- **React Compiler** activado (memoización automática).
- **Plotly** usa la distribución mínima `plotly.js-basic-dist-min`.
- **Imágenes:** logos en `.webp` dentro de `public/`.
- **Caché HTTP:** assets con hash inmutables durante 1 año; `index.html` sin caché; gzip en nginx.
- **Caché de datos:** solo deduplicación de peticiones en vuelo (§9).

---

## 20. Convenciones

- **Prettier** (`prettier.config.js`): sin punto y coma, comillas simples, `trailingComma: all`, ancho 80, 2 espacios.
- **ESLint** (`eslint.config.js`): recomendadas de JS/TS, react-hooks, react-refresh y jsx-a11y.
- **Alias** `@/` → `src/`.
- **Nombres:** componentes y páginas en `PascalCase.tsx` (`*Page.tsx` para páginas); componentes del kit UI en `kebab-case.tsx`; hooks `useXxx.ts`; servicios `*.service.ts`; DTOs `*.dto.ts`; tipos `*.types.ts`; esquemas `*.schema.ts`; constantes `*.constants.ts`.
- **Ramas:** `feat/ts-<nº>-<descripcion>` (p. ej. `feat/ts-260-reportes-participacion-trazabilidad`) que se integran en `main` (el CI también acepta PR a `develop`).
- **Commits:** Conventional Commits en español, con scope: `feat(reports): ...`, `feat(elections): ...`.
- **Planes:** cada tarea tiene su plan en `plans/tarea-<nº>-*.md`.

---

## 21. Troubleshooting

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| Error de CORS en la consola / "Unable to reach the server" | La API no permite el origen o las credenciales | En el backend, permite el origen `http://localhost:5173` con `Access-Control-Allow-Credentials: true` (no se puede usar `*` con credenciales). |
| Las peticiones van a la URL equivocada o se ve `[api] VITE_API_URL is not set` | Falta `.env` o no se reinició Vite | `cp .env.example .env`, ajusta `VITE_API_URL` y reinicia `npm run dev`. En Docker/CI hay que **reconstruir** la imagen: las variables se fijan al hacer el build. |
| Login correcto pero vuelve al login enseguida | La cookie de sesión no se guarda (dominio distinto, `SameSite`/`Secure`) | Usa el mismo esquema y dominio compatibles, o configura la cookie del backend con `SameSite=None; Secure` sobre HTTPS. |
| "Login directo deshabilitado" (404 en `login-direct`) | `VITE_ELECTOR_DIRECT_LOGIN=true` en el front pero no en el backend | Pon `VITE_ELECTOR_DIRECT_LOGIN=false` o activa `ELECTOR_DIRECT_LOGIN_ENABLED` en el backend (solo en pruebas). |
| La sesión se pierde al abrir una pestaña nueva | La sesión está en `sessionStorage` | Comportamiento esperado. |
| Fallo al votar con un error de `crypto.subtle` | Contexto no seguro (HTTP con una IP o un dominio distinto de localhost) | Sirve la app por HTTPS o desde `localhost`. |
| `npm ci` o el build fallan con errores de sintaxis o del motor | Versión de Node antigua | Usa Node 24 (`nvm install 24 && nvm use 24`). |
| 404 al recargar una ruta interna en producción | El servidor no hace fallback de SPA | Usa el `nginx.conf` del repo (`try_files ... /index.html`). |
| El CI falla en "Validate build variables" | Falta una variable de GitHub | Define `VITE_API_URL`, `VITE_ELECTOR_REGULATION_URL` y `VITE_ELECTOR_DIRECT_LOGIN` en las variables del repositorio. |

---

## 22. Deuda técnica y riesgos

1. **Sin tests automatizados** (§17), en una aplicación crítica (votación con criptografía).
2. **Token en `sessionStorage`**: el `accessToken` es accesible desde JavaScript (riesgo ante XSS), aunque la autenticación principal use cookies HttpOnly.
3. **Sin refresh de sesión**: al expirar, el primer 401 redirige al login y se pierde el trabajo en curso (p. ej., el wizard).
4. **IDs de rol fijos en el código** (`TEMPORARY_ADMINISTRATOR_ROLE_ID`, `TEMPORARY_AUDITOR_ROLE_ID` en `constants.ts`, con un TODO): se rompen si cambian en la base de datos.
5. **Rutas `/dev/*` públicas en producción** (`/dev/components`, `/dev/design-tokens`) sin guard ni condición de entorno.
6. **Login directo sin MFA** controlado solo por una variable de build; si se activa por error en producción, se desactiva el segundo factor (también depende del flag del backend).
7. **Código muerto o variables huérfanas**: `VITE_REFRESH_INTERVAL_MS` no se usa; `pages/elector/ElectorProcessPage.tsx` y `pages/error/ErrorBoundaryPage.tsx` no están en el router (no hay `errorElement`, así que un error de render muestra la pantalla por defecto de React Router); `VITE_LAB_MODE` aparece en `.env` locales pero no en el código.
8. **Sin caché de datos del servidor**: peticiones repetidas en cada navegación y lógica de carga duplicada entre hooks (`useDashboardQuery`, `useReportQuery`, etc.).
9. **Idioma inconsistente**: `index.html` con `lang="en"` (afecta a lectores de pantalla) y mensajes de error genéricos en inglés en una UI en español.
10. **Documentación desactualizada**: `README.md` es la plantilla de Vite; `docs/ARCHITECTURE.md` lista como "no instaladas" librerías que ya se usan y versiones de ESLint distintas de `package.json`.
11. **`VITE_ELECTOR_DIRECT_LOGIN` no se pasa al job `build` del CI** (sí al `docker-build`), por lo que el build de los PR no refleja la configuración de release.
12. **Dependencias con rango `^`** (papaparse, plotly, tipos) mezcladas con versiones fijas: builds menos reproducibles fuera de `npm ci`.
13. **Comentario provisional en `vote-flow.ts`** sobre sustituir `cast` por `sign` para pruebas: conviene limpiarlo para evitar confusiones en un módulo sensible.
