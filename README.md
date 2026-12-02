# maxan-auth

Servicio central de autenticación (SSO) del ecosistema Maxan Sistemas.

Provee el login/registro único para **erp.maxansistemas.com**, **maxansistemas.com** (incluida la tienda `/tienda`) y cualquier aplicación futura, emitido desde el subdominio **auth.maxansistemas.com**.

> **Estado (2026-11-04):** desplegado y verificado en producción — **auth.maxansistemas.com** activo (`/health` OK, login real OK). El backend de auth comparte la BD del ERP (schema `usuarios`) y el `JWT_SECRET` de producción.
>
> **Frontend (2026-11-04):** sistema de diseño Maxan adoptado — tokens `@theme --maxan-*`, DM Sans, logo/favicons oficiales, componentes `.btn/.field/.card/.badge`, shell con skip link y `<main>`, `lang="es-CO"`, 404 real en nginx, metadata/OG y Home con enlaces a ERP/tienda/web. Además, `redirect` está restringido a hosts del ecosistema (`src/lib/redirect.ts`), `app`/`redirect` se conservan entre login y registro, los errores son accesibles con foco, hay mostrar/ocultar contraseña, `autocomplete`/`name`, targets de 44 px y contraste corregido.

## Objetivo

Separar la lógica de autenticación que hoy vive dentro del ERP (`maxan-erp`) hacia un servicio independiente que:

- Emite tokens JWT firmados con el **mismo `JWT_SECRET`** del ERP → el ERP valida los tokens sin cambios en su middleware.
- Maneja sesión centralizada vía **cookie httpOnly en el dominio `.maxansistemas.com`** → un login/logout vale para todas las apps.
- Usa la **misma base de datos PostgreSQL del ERP** (schema `usuarios`) → sin duplicación de datos de usuarios.

## Estado actual del ecosistema

| Aplicación | URL | Puerto local | Stack |
|---|---|---|---|
| ERP | erp.maxansistemas.com | 8084 (frontend nginx) → 3001 (backend) | React 19 + Express 5 + PostgreSQL 16 |
| Web corporativa | maxansistemas.com | 4000 (frontend) / 5000 (backend removido) | React 18 + Vite |
| n8n | n8n.maxansistemas.com | 5678 | n8n |
| Soporte | soporte.maxansistemas.com | 8080 | — |
| **Auth (este proyecto)** | **auth.maxansistemas.com** | **8081** | Node/Express + React |
| Evolution | evolution.maxansistemas.com | 8083 | Evolution API |
| Hotelbot | hotelbot.maxansistemas.com | 3000 | — |

> **Nota**: el Caddyfile del servidor ya tiene configurado `auth.maxansistemas.com → reverse_proxy 127.0.0.1:8081` (con `X-Forwarded-Proto/Host/Real-IP`) y `erp.maxansistemas.com → 127.0.0.1:8084`. El contenedor de auth debe exponer **8081** en el host.

## Arquitectura SSO

```
               ┌─────────────────────────────────┐
               │  auth.maxansistemas.com :8081    │
               │  (Express: API + static Login)   │
               │  BD compartida (schema usuarios) │
               │  Emite JWT con MISMO JWT_SECRET  │
               └────────────────┬────────────────┘
      redirige a login         │ cookie de sesión
      si no hay sesión        .maxansistemas.com
               ┌───────────────┴───────────────┐
   erp.maxansistemas.com    maxansistemas.com  │
   (valida JWT igual que hoy,   │   + /tienda  │
    sin cambios en middleware)  └──────────────┘
```

### Flujo de login (SSO por redirect)

1. Usuario visita `erp.maxansistemas.com` sin sesión → la SPA redirige a `auth.maxansistemas.com/login?app=erp&redirect=https://erp.maxansistemas.com/`.
2. Auth valida credenciales → setea **cookie de sesión httpOnly en `.maxansistemas.com`** (`Secure`, `SameSite=None`) → redirige de vuelta a la app original.
3. La app llama `auth.maxansistemas.com/api/auth/session` con `credentials: include` → recibe JWT + perfil (mismo formato que el ERP) → lo guarda en localStorage y opera igual que hoy.
4. Cada request del ERP sigue validando el JWT con su middleware `authenticate` (sin cambios).

**Por qué cookie en lugar de token en URL:** el token no viaja por query string (evita fugas en logs/historial/referer) y el logout central revoca todas las apps. `SameSite=None` + `Secure` es obligatorio por ser cross-subdomain (requiere HTTPS, ya provisto por Caddy).

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express 5 + pg (sin ORM) |
| Frontend | React + Vite + Tailwind CSS 4 |
| Autenticación | jsonwebtoken + bcrypt + cookie de sesión |
| BD | PostgreSQL 16 (compartida con el ERP, schema `usuarios`) |
| Infra | Docker Compose (contenedor expuesto en 8081) |

## Estructura del proyecto (actual)

```
maxan-auth/
├── Backend/                       # API Express 5 (auth SSO funcional)
│   ├── src/
│   │   ├── index.js               # Servidor Express + GET /health + seed al arrancar
│   │   ├── config/
│   │   │   ├── db.js              # Pool pg (conexión a la BD del ERP)
│   │   │   └── auth.js            # JWT_SECRET/EXPIRES, cookie (nombre/dominio/secure)
│   │   ├── middleware/auth.js     # authenticate (Bearer) + authorize (permisos) — igual al ERP
│   │   ├── routes/auth.js         # Rutas /api/auth
│   │   ├── controllers/authController.js  # 8 endpoints (login/register/session/logout/me/...)
│   │   ├── services/sessions.js   # Sesiones: hash sha256, crear/verificar/revocar, cookies
│   │   └── seed/
│   │       ├── permisos.js        # Seed ERP: 23 permisos + roles Admin/Operador/Consultor
│   │       └── tienda.js          # Seed Tienda: permisos tienda.* + rol "Cliente Tienda"
│   ├── Dockerfile                 # Producción (multi-stage, usuario no-root)
│   ├── Dockerfile.dev             # Desarrollo (nodemon)
│   ├── .dockerignore
│   └── package.json
├── frontend/                      # Vite 8 + React 19 + TS 6 + Tailwind CSS 4 (Fase 3 completa)
│   ├── src/
│   │   ├── App.tsx                # Skip link + <main> + rutas /, /login, /register, 404
│   │   ├── main.tsx               # BrowserRouter + AuthProvider
│   │   ├── index.css              # Tailwind 4 + tokens y componentes Maxan
│   │   ├── components/
│   │   │   ├── Logo.tsx           # Logo oficial del ecosistema
│   │   │   └── PasswordField.tsx  # Mostrar/ocultar contraseña accesible
│   │   ├── context/AuthContext.tsx# Sesión vía /api/auth/session, login/logout, JWT localStorage
│   │   ├── lib/
│   │   │   ├── api.ts             # Axios base /api + withCredentials, tipos y helpers
│   │   │   ├── redirect.ts        # Allowlist SSO y contexto app/redirect
│   │   │   └── seo.ts             # title, description, robots y canonical por ruta
│   │   └── pages/
│   │       ├── Home.tsx           # Estado de sesión + enlaces ERP/tienda/web
│   │       ├── Login.tsx          # Login SSO, maneja ?app=?redirect=
│   │       ├── Register.tsx       # Registro clientes de tienda (rol "Cliente Tienda")
│   │       └── NoEncontrada.tsx   # 404 con noindex y recuperación
│   ├── public/                    # Logo, favicons, manifest y robots.txt
│   ├── Dockerfile                 # Build → nginx:alpine (serve dist)
│   ├── Dockerfile.dev             # Vite dev con HMR
│   ├── nginx.conf                 # Proxy /api (variable + resolver DNS Docker; re-resuelve si el backend cambia de IP) + rutas válidas y 404 real
│   ├── .dockerignore
│   └── vite.config.ts             # Plugin tailwind, proxy dev /api → auth-backend (env VITE_API_PROXY), puerto 5175
├── db/
│   └── 01_sesiones.sql            # Migración: tabla usuarios.sesiones (revocación/logout)
├── docker-compose.dev.yml         # Backend + frontend en modo desarrollo
├── docker-compose.prod.yml        # Backend + frontend sobre red maxan_shared
├── .env.example                   # Plantilla de variables
├── .env.dev                       # Valores de desarrollo (commit)
├── .env.prod                      # Valores de producción (NO versionar)
├── deploy.sh                      # Deploy en servidor
└── README.md
```

> El backend de auth implementa toda la lógica de sesión (cookie httpOnly + tabla `usuarios.sesiones`). El frontend (Login/Register/Home + AuthContext) está completo (Fase 3).

## Endpoints API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/login` | Público | Validar credenciales → setea cookie de sesión + devuelve JWT y user |
| `POST` | `/api/auth/register` | Público | Registro de clientes de tienda (flujo nuevo, rol "Cliente Tienda") |
| `GET` | `/api/auth/session` | Cookie | Con la cookie, devuelve JWT + user (roles, permisos, empresa) |
| `POST` | `/api/auth/logout` | Cookie | Invalida la sesión (revoca en BD) y borra la cookie |
| `GET` | `/api/auth/me` | Bearer JWT | Datos del usuario autenticado |
| `POST` | `/api/auth/change-password` | Bearer JWT | Cambiar contraseña (valida actual y confirmación; revoca sesiones y pide re-login) |
| `POST` | `/api/auth/forgot-password` | Público | Envía enlace de recuperación. Respuesta genérica (no revela cuentas). Cooldown 60 s, máx. 3 por 15 min por cuenta, rate limit por IP |
| `POST` | `/api/auth/reset-password` | Público (token) | Cambia la contraseña con el token del correo. Token de un solo uso, 30 min, almacenado como SHA-256 |
| `GET` | `/api/auth/check-first-run` | Público | ¿Existen usuarios? (para onboarding inicial) |
| `POST` | `/api/auth/seed-admin` | Público | Crear admin inicial en producción |
| `GET` | `/health` | Público | Healthcheck con conexión a BD |

### Contrato del JWT (idéntico al ERP)

Payload: `{ id, empresa_id, username, nombres, apellidos, roles[], permisos[] }` — expiración 8h, firmado con el mismo `JWT_SECRET` de producción del ERP.

## Modelo de datos (BD del ERP)

- Se reutiliza el schema `usuarios` existente: `empresas`, `usuarios`, `roles`, `permisos`, `roles_permisos`, `usuarios_roles`.
- **Nueva tabla** `usuarios.sesiones` (id, usuario_id, token_hash, expires_at, created_at) para revocación/logout global.
- **Clientes de tienda**: se crea una empresa genérica **"Clientes Web"** (se recomienda mantener `empresa_id NOT NULL` y no alterar el esquema ni los JOINs del ERP).
- **Nuevo rol seed** "Cliente Tienda" con permisos mínimos (perfil, pedidos).

## Variables de entorno

Definidas en `.env.example` (plantilla), `.env.dev` (desarrollo) y `.env.prod` (producción, no versionar). Se cargan con `--env-file` y `env_file` en cada compose.

| Variable | Descripción |
|---|---|
| `PORT` | Puerto interno del backend (3006; expuesto 8081 vía compose) |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Conexión a la PostgreSQL del ERP |
| `JWT_SECRET` | **Debe coincidir** con el `JWT_SECRET` de producción del ERP |
| `JWT_EXPIRES_IN` | Duración del token (por defecto `8h`) |
| `COOKIE_DOMAIN` | `.maxansistemas.com` |
| `CORS_ORIGINS` | `https://erp.maxansistemas.com,https://maxansistemas.com` (con `credentials`) |
| `PUBLIC_URL` | `https://auth.maxansistemas.com` (base del enlace de recuperación) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Servidor SMTP (Brevo, Zoho, Gmail, Resend SMTP...). Obligatorios en producción: `SMTP_HOST`, `MAIL_FROM`, `PUBLIC_URL` |
| `MAIL_FROM`, `MAIL_FROM_NAME`, `MAIL_REPLY_TO` | Remitente verificado en el proveedor y reply-to |

> Desarrollo: `docker-compose.dev.yml` levanta **Mailpit** (`http://localhost:8025`) como SMTP de pruebas; el enlace de recuperación apunta a `http://localhost:5175`.

## Desarrollo

Levantar todo el entorno de desarrollo (backend con nodemon + frontend con HMR) con un solo comando:

```bash
# Levantar backend (3006) + frontend (5175) en contenedores dev
docker compose -f docker-compose.dev.yml --env-file .env.dev up
```

- **Backend**: `http://localhost:3006/health` — se conecta a la BD del ERP (`host.docker.internal:5433` → `maxan_db_dev`).
- **Frontend**: `http://localhost:5175` — Vite con hot reload, proxy `/api` → `auth-backend:3006`.
- `--env-file .env.dev` es obligatorio: el compose usa `${DB_HOST}` y `${DB_PORT}` desde ahí.

> **Nota de puertos (estandarizados)**: la BD dev del ERP usa el puerto host **5433** en todos los proyectos (compose del ERP, backend del ERP y auth). El frontend dev de auth usa **5175** (único del ecosistema: ERP 5173, Bekko 5174, web 5176) para poder levantar los tres simultáneamente.

Alternativa sin Docker (backend y frontend con npm local):

```bash
cd Backend && npm run dev        # Backend en 3006
cd frontend && npm run dev       # Frontend en 5175 (proxy → auth-backend, ajustar VITE_API_PROXY)
```

## Despliegue (Docker)

Dos compose files siguiendo el patrón de `maxan-erp`:

- **`docker-compose.dev.yml`** — solo desarrollo (backend + frontend con volúmenes y HMR).
- **`docker-compose.prod.yml`** — producción: `auth-backend` (expose 3006, interno) + `auth-frontend` (`127.0.0.1:8081:80`, el puerto que ya espera el Caddyfile), sobre la red compartida **`maxan_shared`**.

### Red compartida `maxan_shared` (prerrequisito del ecosistema)

maxan-auth comparte la PostgreSQL del ERP. El postgres del ERP y el backend de auth se comunican por una **red Docker externa compartida**:

```bash
# Una sola vez por servidor (ya lo crea deploy.sh automáticamente)
docker network create maxan_shared
```

- El `docker-compose.prod.yml` del **ERP** une su servicio `postgres` a `maxan_shared`.
- `auth-backend` resuelve la BD por DNS de contenedor: `DB_HOST=maxan_db`, `DB_PORT=5432`.
- La BD solo la administra el ERP; auth no levanta postgres propio.

### Desplegar en el servidor

```bash
bash deploy.sh
```

`deploy.sh` endurecido:
1. Valida el compose (`docker compose config --quiet`) y exige `JWT_SECRET` (falla si falta).
2. Hace **backup** de la BD del ERP (`pg_dump` del contenedor `maxan_db` → `~/backups/maxan-auth/`).
3. `git pull --ff-only origin main`.
4. Crea la red `maxan_shared` (si falta) + `docker compose up -d --build` + `prune`.
5. **Health check** de `http://127.0.0.1:8081/health`; si falla, imprime logs y sale con código de error.

Equivalente manual:

```bash
docker network create maxan_shared           # solo la primera vez
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

> `.env.prod` en el servidor debe incluir `JWT_SECRET` con el **mismo valor** que el del ERP, y `DB_USER/DB_PASSWORD/DB_NAME` reales. Sin `JWT_SECRET` el backend no arranca en producción (error explícito).

## Flujo de trabajo git

- **`main`** — lo que está en producción. Solo se actualiza con `git pull --ff-only` en el servidor.
- **`develop`** — rama de integración/pruebas (dev local).
- Regla: **nunca probar en producción**; todo pasa por `develop` y luego se mergea a `main`.

```
git checkout main && git merge develop && git push origin main   # publicar cambios
```

## Integración con las apps

### ERP (`maxan-erp`)
1. `Login.tsx` → redirige a `auth.maxansistemas.com/login?app=erp&redirect=...` (flag `AUTH_DELEGATED=true`).
2. Interceptor 401 en `lib/api.ts` → en vez de ir a `/login`, redirigir a auth (guardando la URL original).
3. `AuthContext.login()` → llamar a `auth.../api/auth/session` con `withCredentials: true`; `logout()` también llama a auth.
4. Mantener `JWT_SECRET` de producción idéntico al de auth.

### Web corporativa (`maxanSistemas.com`)
1. Conectar la ruta `/tienda` en `App.jsx` (el componente `Tienda.jsx` ya existe).
2. Botón "Iniciar sesión" en el Navbar → redirige a auth; si hay sesión mostrar "Hola, {nombre}" + logout.

### Tienda (`/tienda`)
- Catálogo público con cotización por WhatsApp (sin login obligatorio).
- Login **opcional** para clientes: ver precios especiales e histórico de cotizaciones/pedidos.
- Registro público de clientes vía `POST /api/auth/register`.

## Fases de implementación

1. **Fundación**: repo auth (backend login/session/logout/register + frontend Login/Register), compartir `JWT_SECRET`, desplegar en 8081.
2. **Integración ERP**: delegar login (flag `AUTH_DELEGATED`), probar contra auth local.
3. **Tienda**: conectar `/tienda`, Navbar con login opcional, flujo de registro de clientes.
4. **Ecosistema**: login en web corporativa, logout global, refinamientos (refresh token, recuperación de contraseña).

## Referencias

- Servidor: Notion "SERVER.md — Configuración del Servidor Maxan"
- Caddyfile: `auth.maxansistemas.com → reverse_proxy localhost:8081` (ya configurado)
- Proyecto fuente: `maxan-erp` (autenticación actual a migrar)


## Mejoras de arquitectura (Actualización)

### Principios
- Mantener el MVP simple; las mejoras avanzadas deben dejarse preparadas o documentadas, no bloquear la salida a producción.
- El README es la fuente de verdad del proyecto y debe mantenerse actualizado conforme avance el desarrollo.

### Mejoras futuras planificadas
- Migrar de HS256 compartido a RS256 (clave privada en Auth y clave pública en consumidores).
- Incorporar Refresh Tokens.
- Preparar autenticación OAuth (Microsoft y Google).
- Preparar soporte para MFA.
- Ampliar la tabla `usuarios.sesiones` con IP, user_agent, dispositivo y última actividad.
- Agregar auditoría de inicios de sesión.
- Preparar catálogo de aplicaciones para permisos por aplicación.
- Evaluar uso de UUID como identificador público.

## Plan de implementación y seguimiento

### Fase 1 - Fundación
- [x] Estructura del proyecto
- [x] Docker (compose dev/prod + red compartida maxan_shared)
- [x] Variables de entorno (.env.example / .env.dev / .env.prod)
- [x] Conexión PostgreSQL (probada contra maxan_db_dev: health + login en contenedores)

### Fase 2 - Backend
- [x] Login
- [x] Logout
- [x] Session
- [x] Register
- [x] Cookie HttpOnly
- [x] JWT
- [x] Revocación de sesiones
- [x] Healthcheck
- [x] Migración `usuarios.sesiones` aplicada en dev
- [x] Seed "Cliente Tienda" + empresa "Clientes Web"

### Fase 3 - Frontend
- [x] Login
- [x] Register
- [x] Manejo de sesión
- [x] Redirecciones SSO
- [x] Sistema de diseño Maxan, shell accesible, metadata/OG y 404 real (WP-20)
- [x] Registro con confirmación, checklist, consentimiento y recuperación/cambio de contraseña (WP-21)
- [x] Prueba en navegador del flujo WP-21 (Mailpit): 14/14 checks E2E en dev (2026-12-02, Chrome headless)
- [ ] Lighthouse de nuevas pantallas
- [ ] Despliegue a producción: migración `28_password_reset_tokens.sql` y variables SMTP en `.env.prod`

### Fase 4 - Integración ERP
- [x] Código SSO preparado en maxan-erp (rama `develop`, flag `VITE_AUTH_DELEGATED` off por defecto)
- [ ] Probar flujo con flag activo (dev y prod)
- [ ] Activar flag en el build de producción
- [ ] Logout global

### Fase 5 - Integración Web y Tienda
- [ ] Login opcional
- [ ] Registro clientes
- [ ] Navbar con sesión

### Fase 6 - Despliegue
- [x] Config de producción endurecida (JWT_SECRET obligatorio, backup + health check en deploy.sh)
- [x] Repos git listos (main/develop) + maxan-erp pusheado (red maxan_shared)
- [x] Repo GitHub `maxan-auth` creado y pusheado (main + develop)
- [x] Servidor: red maxan_shared + postgres del ERP en ella + `.env.prod` con JWT_SECRET real + migración `01_sesiones.sql`
- [x] Desplegado y verificado: https://auth.maxansistemas.com/health OK, login real OK (2026-08-07)
- [ ] Pruebas E2E

### Fase 7 - Hardening (Post-MVP)
- [ ] Refresh Tokens
- [ ] RS256
- [ ] OAuth
- [ ] MFA
- [ ] Auditoría
- [ ] Gestión de sesiones
