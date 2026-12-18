# Contexto del proyecto: maxan-auth

## Propósito
Servicio central de autenticación (SSO) del ecosistema Maxan Sistemas. Login/registro único para **erp.maxansistemas.com**, **maxansistemas.com** (incluida `/tienda`) y apps futuras, emitido desde **auth.maxansistemas.com** (puerto local **8081**).

## Regla de documentación
Actualizar **AGENTS.md** y **README.md** conforme avanza el desarrollo. El README es la fuente de verdad del proyecto.

## Estado actual (real)
- `frontend/` — **Fase 3 + Fase 4 SSO completadas, sistema de diseño WP-20 y recuperación/cambio de contraseña WP-21 (implementado y probado en navegador dev 14/14 el 2026-12-02; pendiente despliegue en producción)**: React 19 + Vite 8 + TS 6 + Tailwind CSS 4 + react-router-dom v7 + axios. Tokens `@theme --maxan-*` (sin `brand-*`), DM Sans, logo/favicons oficiales, componentes `.btn/.field/.card/.badge`, shell con skip link y `<main id="contenido">`, `lang="es-CO"`, ruta 404 propia con `noindex`, metadata/OG/manifest, `usePageMeta` (`src/lib/seo.ts`) y Home de cuenta con enlaces a ERP/tienda/web. Páginas Login/Register con `AuthContext` (sesión en mount vía `/api/auth/session` con `credentials: include`, login retorna `{ token, user }` para SSO redirect, logout, JWT en localStorage), manejo de `?app`/`?redirect` para SSO (allowlist en `src/lib/redirect.ts`, contexto conservado entre login y registro), errores accesibles con foco, mostrar/ocultar contraseña y targets de 44 px. `src/lib/api.ts` (axios base `/api` + `withCredentials`). Dockerfile (prod nginx + dev Vite), nginx.conf (proxy `/api` → `auth-backend:3006`; rutas válidas con 200 y ruta desconocida con **404 real**) y `vite.config.ts` (plugin tailwind, proxy `/api`, puerto dev 5175).
- `Backend/` — Auth SSO **funcional** (Fase 2): Express 5 + `pg` + `bcrypt` + `jsonwebtoken` + `cookie-parser`. `src/index.js` (servidor, `GET /health`, seed "Cliente Tienda" al arrancar, `app.locals.pool`), `src/config/{db,auth}.js`, `src/middleware/auth.js` (`authenticate`/`authorize` idénticos al ERP), `src/routes/auth.js` + `src/controllers/authController.js` (8 endpoints), `src/services/sessions.js` (sesiones sha256 + cookies httpOnly, `sameSite: "lax"` en dev / `"none"` en prod). Backend en puerto 3006.
- `db/` — ~~`01_sesiones.sql`~~ **eliminado**: centralizado en el repo `maxan-db`. La tabla `usuarios.sesiones` está incluida en `../maxan-db/init/` (schema `01_usuarios.sql`) y en el seed. Aplicada contra `maxan_db_dev` y contra la BD prod del ERP (`maxan_erp`).
- **Producción desplegada y verificada (2026-08-07)**: `auth.maxansistemas.com` activo. Backend container healthy (healthcheck interno + `/health` con `db: connected` vía nginx), frontend nginx en `127.0.0.1:8081` (Caddy). Verificado: `GET /api/auth/check-first-run` → 200, `GET /api/auth/session` sin cookie → 401, **login real desde el navegador OK**. Backup pre-deploy: `~/backups/maxan-auth/auth_pre_20260807_094059.dump`.
- `README v1.md` — Versión anterior, obsoleta; la fuente es `README.md`.
- `deploy.sh` — Deploy en servidor endurecido: valida compose (exige `JWT_SECRET`), backup BD (`pg_dump` de `maxan_db`), `git pull --ff-only`, crea red si falta, `up --build`, health check real vía `/health` con rollback sugerido. Lee `.env.prod` con `grep` (nunca `source`, evita errores con valores con caracteres especiales).

## Ecosistema
| Aplicación | URL | Puerto local | Stack |
|---|---|---|---|
| ERP | erp.maxansistemas.com | 8084 → 3001 | React 19 + Express 5 + PostgreSQL 16 |
| Web corporativa | maxansistemas.com | 4000 | React 18 + Vite |
| **Auth (este proyecto)** | **auth.maxansistemas.com** | **8081** | Node/Express + React |
| n8n | n8n.maxansistemas.com | 5678 | n8n |
| Soporte | soporte.maxansistemas.com | 8080 | — |
| Evolution | evolution.maxansistemas.com | 8083 | Evolution API |
| Hotelbot | hotelbot.maxansistemas.com | 3005 | — |

> **Caddyfile real** (`/etc/caddy/Caddyfile`): `auth.maxansistemas.com → reverse_proxy 127.0.0.1:8081` (con `header_up X-Forwarded-Proto/Host/Real-IP`) y `erp.maxansistemas.com → reverse_proxy 127.0.0.1:8084`. El contenedor de auth debe exponer **8081** en el host.
>
> ```
> auth.maxansistemas.com {
>     reverse_proxy 127.0.0.1:8081 {
>         header_up X-Forwarded-Proto {scheme}
>         header_up X-Forwarded-Host  {host}
>         header_up X-Real-IP         {remote_host}
>     }
> }
>
> erp.maxansistemas.com {
>     reverse_proxy 127.0.0.1:8084 {
>         header_up X-Forwarded-Proto {scheme}
>         header_up X-Forwarded-Host  {host}
>         header_up X-Real-IP         {remote_host}
>     }
> }
> ```
> Otros subdominios activos: `maxansistemas.com` → 4000 (frontend) + `/api/*` → 5000, `n8n` → 5678, `soporte` → 8080, `evolution` → 8083, `hotelbot` → 3005 (pendiente en servidor).

## Docker (desarrollo y producción)

Sigue el patrón de **maxan-erp** (dos compose: dev y prod). La BD es compartida con el ERP → auth **no** levanta postgres propio.

> **Esquema centralizado**: la BD compartida del ecosistema (schemas, sesiones, seed) proviene del repo **`github.com/Abenthan/maxan-db`** (`/init` y `/seeds`), no de `db/` de ningún app. Este repo ya no trae carpeta `db/`.

| Archivo | Uso | Servicios |
|---|---|---|
| `docker-compose.dev.yml` | Desarrollo (`--env-file .env.dev`) | `auth-backend` (nodemon, bind mount) + `auth-frontend` (Vite HMR) |
| `docker-compose.prod.yml` | Producción (`--env-file .env.prod`) | `auth-backend` (expose 3006) + `auth-frontend` (`127.0.0.1:8081:80`) |

**Red compartida `maxan_shared`** (prerrequisito del ecosistema):
- Crear una vez: `docker network create maxan_shared` (también lo hace `deploy.sh`).
- El `docker-compose.prod.yml` del **ERP** une su servicio `postgres` a `maxan_shared` (cambio ya aplicado en maxan-erp).
- En producción auth-backend resuelve la BD por DNS de contenedor: `DB_HOST=maxan_db`, `DB_PORT=5432`.
- En desarrollo auth-backend conecta al postgres dev del ERP vía `host.docker.internal`. **Puerto host estandarizado: 5433** (coincide con el `docker-compose.dev.yml` del ERP y el `DB_PORT=5433` de su backend). `.env.dev` usa `DB_PORT=5433`.

**Contenedores**: `maxan-auth-backend[-dev]`, `maxan-auth-frontend[-dev]`. Backend interno en 3006 (no expuesto en prod); frontend expone 8081 (Caddy) en prod y **5175** en dev (Vite HMR, puerto único del ecosistema para evitar choque con ERP 5173, Bekko 5174 y web 5176).

**Dockerfiles**: backend prod multi-stage `node:20-alpine` (no-root, healthcheck `/health`), backend dev `node:20-alpine` + nodemon; frontend prod builder node → `nginx:alpine` + `nginx.conf` (proxy `/api/` → `auth-backend:3006` **con variable + `resolver 127.0.0.11 valid=10s`**; `/`, `/login`, `/register` y las rutas WP-21 sirven la SPA con 200 y las rutas desconocidas devuelven **404 real** sin afectar `/api/` ni `/health`), frontend dev Vite con HMR. `.dockerignore` en ambos.

> **Fix infra 2026-12-02 (incidente catálogo tienda/auth 502)**: el `proxy_pass` estático cacheaba la IP del backend al arrancar; al recrearse `auth-backend` (cambio de IP en `maxan_shared`), nginx quedaba apuntando a la IP vieja → 502 permanente. Ahora `set $auth_backend http://auth-backend:3006` + `proxy_pass $auth_backend$request_uri` re-resuelve el DNS en tiempo de petición. Además el healthcheck del frontend pasó de `http://localhost:80/` (resolvía a IPv6 `[::1]` → `unhealthy` permanente) a `http://127.0.0.1:80/` (mismo fix que tienda WP-11). Remediación inmediata del incidente: `docker exec maxan-auth-frontend nginx -s reload`.

## Arquitectura SSO
- Auth emite JWT firmados con el **mismo `JWT_SECRET`** de producción del ERP → el ERP valida tokens sin cambios en su middleware.
- **Producción**: sesión centralizada vía **cookie httpOnly en `.maxansistemas.com`** (`Secure`, `SameSite=None`) → un login/logout vale para todas las apps.
- **Desarrollo**: cookie `sameSite: "lax"` + `secure: false` (HTTP). JWT se pasa via `?token=` en la URL al redirigir al ERP (evita problemas cross-origin con cookies en dev).
- Misma **PostgreSQL del ERP**, schema `usuarios` → sin duplicación de datos.

### Acceso por aplicación (portal de soporte, 2026-12-18, rama `portal-soporte`)
- El JWT incluye además `tercero_id` (empresa cliente del usuario, `usuarios.usuarios.tercero_id`, o `null`) e `interno` (`true` si tiene algún rol con `usuarios.roles.externo = false`). Requiere la migración `maxan-db/35_portal_soporte_clientes.sql` (columnas `tercero_id`, `contacto_id`, `roles.externo`): **aplicarla antes de desplegar auth**, si no el login falla.
- Roles de cliente (`externo = true`): Cliente Tienda y Cliente Helpdesk. Se combinan entre sí, nunca con roles internos (lo valida el ERP al asignar roles). `seed/tienda.js` marca Cliente Tienda como externo.
- `Frontend/src/lib/apps.ts`: catálogo de apps y `puedeEntrar(user)` — ERP solo `interno`; Soporte (`soporte.maxansistemas.com`) con permiso `soporte.acceso` y `tercero_id`; tienda y web para todos. Destino según `?app=` o el host del `redirect`.
- `Login.tsx`: si el usuario no puede entrar al destino **no redirige** (el ERP lo rechazaría → bucle) y muestra "Sin acceso a …" con "Ver mis aplicaciones" / "Entrar con otra cuenta". `Home.tsx` lista solo las apps permitidas.
- Es guía de UX: la protección real está en cada app (el ERP responde 403 `SIN_ACCESO_ERP` a tokens con `interno: false` y su login propio rechaza cuentas sin rol interno).
- `soporte.maxansistemas.com` agregado a la allowlist de redirect del frontend; en producción hay que añadirlo también a `CORS_ORIGINS` de `.env.prod` (allowlist del backend).
- **Bloqueo de despliegue (revisado en el servidor el 2026-12-18)**: producción está en `8865f5c`; `main` trae además WP-20/21, y `config/mail.js` **lanza error en producción sin `SMTP_HOST`/`MAIL_FROM`/`PUBLIC_URL`** → desplegar sin SMTP tumba el login del ERP y la tienda. En `.env.prod` solo existe `PUBLIC_URL` y falta la migración 28 en `maxan_erp`. El usuario pondrá el SMTP; hasta entonces no se despliega auth. Al editar `.env.prod`, corregir `CORS_ORIGINS`: hoy tiene `,<https://tienda.maxansistemas.com` (un `<` de más). Guía: `../maxan-soporte/README.md`.
- Dev: `docker-compose.dev.yml` usa `nodemon --legacy-watch` y `VITE_WATCH_POLLING=true` (Docker Desktop en Windows no propaga eventos de archivos).
- Verificado en dev (Chrome headless): cliente en login propio del ERP → "Esta cuenta no tiene acceso al ERP"; cliente en auth con destino ERP → "Sin acceso a ERP" sin navegaciones extra; inicio del cliente → Soporte, Tienda, Sitio; Operador → redirigido al ERP.

### Flujo de login (SSO por redirect)
1. SPA del ERP sin sesión → redirige a `auth.maxansistemas.com/login?app=erp&redirect=...`.
2. Auth valida credenciales → setea cookie de sesión → redirige a la app original **con `?token=<jwt>` en la URL**.
3. La app extrae el JWT de la URL → lo guarda en localStorage → valida con `/api/auth/me` (Bearer) → logueado.
4. Visitas futuras: token en localStorage → valida con `/api/auth/me` directamente (sin cookie cross-origin).
5. Cada request del ERP sigue validando el JWT con su middleware `authenticate` (sin cambios).

### ⚠️ Estado de producción del redirect (2026-08)
**`maxan-auth` SÍ está desplegado y `auth.maxansistemas.com` es funcional.** Sin embargo, al entrar a `erp.maxansistemas.com` **todavía NO se redirige a auth**: el ERP usa su login propio. Esto es **esperado**: el redirect lo decide el **ERP** (lado cliente), no auth.

#### Por qué no redirige aún
El ERP solo delega a auth cuando su build de producción compila con `VITE_AUTH_DELEGATED=true` (`frontend/src/lib/authSso.ts`). Si ese flag no está `true` en el `.env` que genera el build desplegado, el ERP nunca llama a `redirectToAuthLogin()` y usa su `pages/Login.tsx` local. Desplegar auth no basta.

#### Cómo activar el redirect en producción (chequeo lado ERP)
1. En `~/maxan-erp` verificar/poner en el `.env` del frontend (build de producción):
   ```
   VITE_AUTH_DELEGATED=true
   VITE_AUTH_URL=https://auth.maxansistemas.com
   ```
2. Rebuild + redeploy del frontend ERP: `cd ~/maxan-erp && bash deploy.sh`.
3. Auth no necesita cambios para el redirect (ya responde en `auth.maxansistemas.com`).

#### Verificación rápida del lado auth (que todo esté OK)
- `GET https://auth.maxansistemas.com/health` → `{"status":"ok","db":"connected"}`.
- `GET https://auth.maxansistemas.com/api/auth/check-first-run` → 200.
- `GET https://auth.maxansistemas.com/api/auth/session` sin cookie → 401 (correcto).
- Login real en `https://auth.maxansistemas.com/login` → OK.
- `~/maxan-auth/.env.prod`: `JWT_SECRET` idéntico al de `~/maxan-erp/.env`; `COOKIE_DOMAIN=.maxansistemas.com`; `CORS_ORIGINS` incluye `https://erp.maxansistemas.com`; `DB_*` apuntando a `maxan_db:5432` (red `maxan_shared`).

## Referencia: autenticación actual del ERP (maxan-erp)
Fuente de verdad del comportamiento a replicar: `D:\Desarrollos\maxan-erp\AGENTS.md`.
- **JWT**: payload `{ id, empresa_id, username, nombres, apellidos, roles[], permisos[] }`, expiración 8h, `jsonwebtoken`, envío `Authorization: Bearer <token>` vía interceptor axios, almacenado en localStorage.
- **Schema `usuarios`**: `empresas`, `usuarios`, `roles`, `permisos`, `roles_permisos`, `usuarios_roles`.
- **Middleware**: `authenticate` (verifica token) y `authorize(...permisos)`.
- **Seed automático**: 21 permisos + 3 roles (Administrador, Operador, Consultor).
- **First-run**: `GET /api/auth/check-first-run` → si no hay usuarios redirige a `/register` (crea empresa + admin).

## Referencia: web corporativa (maxanSistemas.com)
- Frontend-only React 18 + Vite + Tailwind CSS 4 (`@tailwindcss/vite`, cero config) + `react-router-dom` v7 + `lucide-react` + `@n8n/chat`.
- `Tienda.jsx` ya existe pero **no está conectada** al ruteo (solo `/*` → Inicio y `/agenda` → Agenda).
- Ruta de tienda a conectar: `/tienda`.

## Stack planificado (maxan-auth)
| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express 5 + pg (sin ORM) |
| Frontend | React + Vite + Tailwind CSS 4 |
| Autenticación | jsonwebtoken + bcrypt + cookie de sesión |
| BD | PostgreSQL 16 (compartida con el ERP, schema `usuarios`) |
| Infra | Docker Compose (contenedor expuesto en 8081) |

## Endpoints API (implementados en Fase 2)
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/login` | Público | Valida credenciales → crea sesión en BD + cookie `maxan_session` + devuelve JWT y user |
| `POST` | `/api/auth/register` | Público | Registro de clientes de tienda (rol "Cliente Tienda", empresa "Clientes Web", `username = email`) |
| `GET` | `/api/auth/session` | Cookie | Con la cookie válida, refresca JWT y devuelve token + user |
| `POST` | `/api/auth/logout` | Cookie | Revoca sesión en `usuarios.sesiones` + borra cookie (logout global) |
| `GET` | `/api/auth/me` | Bearer JWT | Datos del usuario autenticado |
| `POST` | `/api/auth/change-password` | Bearer JWT | Cambiar contraseña (revoca sesiones y pide re-login) |
| `POST` | `/api/auth/forgot-password` | Público | Enlace de recuperación por SMTP (respuesta genérica, cooldown, rate limit) |
| `POST` | `/api/auth/reset-password` | Público (token) | Reset con token de un solo uso (SHA-256 en `usuarios.password_reset_tokens`, 30 min) |

WP-21 (registro reforzado + recuperación/cambio): registro exige `password_confirm` y `acepta_datos`; pantallas `/forgot-password`, `/reset-password` (token en fragmento `#token=`, no llega a logs) y `/change-password`. Limitación conocida: los JWT ya emitidos al ERP siguen válidos hasta 8 h tras un cambio/reset; revocarlos exige cambios en el middleware del ERP.

**Verificación WP-20/21 (2026-12-02)**: trabajo commiteado (`23a5474`) y fusionado con el fix DNS (`d2db8e0`, merge de `8865f5c`); `tsc -b && vite build` OK, `eslint` 0/0, `node --check` OK en todo el backend. Migración `28_password_reset_tokens.sql` ya aplicada en `maxan_db_dev`. **Prueba E2E en navegador (Chrome headless + puppeteer-core) contra el dev con mailpit: 14/14 PASS** — registro sin consentimiento rechazado; registro OK → `/login?registered=1`; login; forgot-password con respuesta genérica y email en mailpit con enlace `#token=`; cooldown 60 s (segunda solicitud no envía otro email); reset → `/login?reset=1`; contraseña vieja inválida y nueva válida; reutilización del token rechazada; change-password → logout + `/login?changed=1` sin token; login con contraseña cambiada; 404 real de ruta desconocida. **Pendiente para producción**: SMTP real en `.env.prod` (`SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM` verificado, `MAIL_FROM_NAME`, `MAIL_REPLY_TO`, `PUBLIC_URL`) + migración 28 en `maxan_erp` (backup antes) + `bash deploy.sh`; el backend no arranca en prod sin esas variables.
| `GET` | `/api/auth/check-first-run` | Público | ¿Existen usuarios? (onboarding inicial) |
| `POST` | `/api/auth/seed-admin` | Público | Crear admin inicial; **solo si no existen usuarios**, si existen → **409** |
| `GET` | `/health` | Público | Healthcheck con conexión a BD |

## Modelo de datos
- Reutiliza schema `usuarios` del ERP.
- **Nueva tabla** `usuarios.sesiones` (id, usuario_id, token_hash, expires_at, created_at) para revocación/logout global.
- Empresa genérica "Clientes Web" para clientes de tienda (`empresa_id NOT NULL`, sin alterar esquema ni JOINs del ERP).
- Nuevo rol seed "Cliente Tienda" con permisos mínimos.

## Variables de entorno (planificadas)
`PORT` (p.ej. 3006; expuesto 8081 vía compose), `DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME`, `JWT_SECRET` (**idéntico al ERP**), `JWT_EXPIRES_IN` (default `8h`), `COOKIE_DOMAIN` (`.maxansistemas.com`), `CORS_ORIGINS`, `PUBLIC_URL`.

## Fases de implementación
1. **Fundación**: repo auth (backend login/session/logout/register + frontend Login/Register), compartir `JWT_SECRET`, desplegar en 8081.
2. **Integración ERP**: delegar login (flag `AUTH_DELEGATED`), probar contra auth local.
3. **Tienda**: conectar `/tienda`, Navbar con login opcional, registro de clientes.
4. **Ecosistema**: login en web corporativa, logout global, refinamientos.

## Próximos pasos (retomar sesión)
- **Estado**: Producción **DESPLEGADA y verificada** (2026-08-07) — `auth.maxansistemas.com` activo, `/health` OK (BD conectada), `check-first-run` 200, `session` 401 sin cookie, login real en navegador OK. Backend y Frontend Fase 2/3 completados. Git: ramas **`main`** (producción) y **`develop`** (pruebas) pusheadas en `github.com/Abenthan/maxan-auth`; maxan-erp pusheado (`a04aafe`: red `maxan_shared` + deploy + puerto dev). `deploy.sh` robusto (grep de `.env.prod`, backup, pull ff-only, health check real).
- **Infra producción**: red `maxan_shared` creada; `maxan_db` (postgres del ERP) en ella; auth-backend conecta por DNS `maxan_db:5432`. `~/maxan-auth/.env.prod` con `JWT_SECRET` real **idéntico** al de `~/maxan-erp/.env` (ambos actualizados; los usuarios del ERP re-loguean una vez). Migración `01_sesiones.sql` aplicada en prod. Frontend expone `127.0.0.1:8081` (Caddy).
- **Usuario de prueba creado en dev**: `cliente.prueba@test.com` / `secreto123` (empresa "Clientes Web", rol "Cliente Tienda", permisos `tienda.perfil`, `tienda.pedidos`).
- **Detalles clave**: el backend requiere `app.locals.pool` (seteado en `index.js`); `trust proxy` habilitado (headers X-Forwarded de Caddy+nginx); cookie prod = `Secure` + `SameSite=None` + dominio `.maxansistemas.com`; cookie dev = `secure: false` + `sameSite: "lax"` (HTTP). Login retorna `{ token, user }` para que Login.tsx pueda pasarlo en la URL de redirect.
- **Pendientes**:
  1. ~~Fase 4 — Integración ERP~~ **FUNCIONAL EN DEV** (2026-08-26): SSO redirect flow con token-via-URL verificado. Cookie `sameSite: "lax"` en dev. **En producción el redirect aún NO está activo** (el ERP usa su login propio mientras su build no tenga `VITE_AUTH_DELEGATED=true`). Falta: activar `VITE_AUTH_DELEGATED=true` en el build de producción del ERP (`~/maxan-erp`) + probar en HTTPS/cookie `SameSite=None` + `Secure`.
  2. Fase 3/Tienda — conectar `/tienda` en web corporativa, Navbar con login opcional, registro de clientes.
  3. Caddyfile servidor: `hotelbot.maxansistemas.com → 3005` (pendiente manual).
- **Envío del JWT**: en dev se pasa via `?token=` en la URL (query param, no fragment). En prod se usa cookie httpOnly. El token en URL se limpia inmediatamente con `history.replaceState`.

## Comandos de desarrollo
```bash
# Entorno dev completo (backend nodemon 3006 + frontend Vite HMR 5175)
docker compose -f docker-compose.dev.yml --env-file .env.dev up

# Sin Docker (alternativa)
cd Backend && npm run dev
cd frontend && npm run dev

# Producción
bash deploy.sh
```

## Notas de desarrollo (SSO dev ERP ↔ auth)

- **Importante**: en dev, el ERP se levanta en el host (`npm run dev` en maxan-erp) y auth **solo con Docker** (`docker compose -f docker-compose.dev.yml --env-file .env.dev up`). **NO** ejecutar `npm run dev` del backend/frontend de auth en el host: esos procesos escuchan en `:3006`/`:5175` por IPv6 y secuestran los puertos de los contenedores (causa de 500/502/loop SSO). Verificado: matando el hijo `node` basta, los padres `npm`/`nodemon` respawnean; hay que matar todo el árbol.
- **Mismo-origen en dev (Fase 4 ERP)**: en `maxan-erp/frontend`:
  - `vite.config.ts` agrega proxy `/auth-sso` → `http://127.0.0.1:3006` (rewrite quita el prefijo).
  - `src/lib/authSso.ts` usa `AUTH_API_BASE = (VITE_AUTH_DELEGATED && DEV) ? "/auth-sso" : AUTH_URL` para `fetchAuthSession`/`authLogout`. La página de login (navegación completa) sigue usando `AUTH_URL` (`http://localhost:5175` en dev).
  - Esto evita el bloqueo de cookies cross-origen del navegador real (dev): el flujo completo queda validado con e2e headless (Edge y Chrome): login → cookie `maxan_session` → `session 200` → ERP logueado, sin loop.
  - Tras tocar `vite.config.ts` del ERP hay que reiniciar su Vite (no es hot-reload).
- **Fix redirect loop (2026-08-26)**: el flujo SSO original (cookie cross-origin) fallaba en dev porque Chrome rechaza `SameSite=None` sin `Secure` en HTTP. Solución: auth `Login.tsx` pasa JWT via `?token=` en URL al redirigir al ERP. ERP `AuthContext` extrae token de URL (Effect 1) y valida con `/auth/me` (Effect 3). La cookie sigue usándose como fallback en prod (Effect 2).
- Login de prueba dev (auth): `Abenthan` / `Maxan:0102`.
