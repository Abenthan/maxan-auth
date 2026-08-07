# Contexto del proyecto: maxan-auth

## Propósito
Servicio central de autenticación (SSO) del ecosistema Maxan Sistemas. Login/registro único para **erp.maxansistemas.com**, **maxansistemas.com** (incluida `/tienda`) y apps futuras, emitido desde **auth.maxansistemas.com** (puerto local **8081**).

## Regla de documentación
Actualizar **AGENTS.md** y **README.md** conforme avanza el desarrollo. El README es la fuente de verdad del proyecto.

## Estado actual (real)
- `frontend/` — **Fase 3 completada**: React 19 + Vite 8 + TS 6 + Tailwind CSS 4 + react-router-dom v7 + axios. Páginas Login/Register (card minimal marca Maxan), Home con estado de sesión, `AuthContext` (sesión en mount vía `/api/auth/session` con `credentials: include`, login/logout, JWT en localStorage), manejo de `?app`/`?redirect` para SSO. `src/lib/api.ts` (axios base `/api` + `withCredentials`). Dockerfile (prod nginx + dev Vite), nginx.conf (proxy `/api` → `auth-backend:3006`) y `vite.config.ts` (plugin tailwind, proxy `/api`, puerto dev 5175).
- `Backend/` — Auth SSO **funcional** (Fase 2): Express 5 + `pg` + `bcrypt` + `jsonwebtoken` + `cookie-parser`. `src/index.js` (servidor, `GET /health`, seed "Cliente Tienda" al arrancar, `app.locals.pool`), `src/config/{db,auth}.js`, `src/middleware/auth.js` (`authenticate`/`authorize` idénticos al ERP), `src/routes/auth.js` + `src/controllers/authController.js` (8 endpoints), `src/services/sessions.js` (sesiones sha256 + cookies httpOnly), `src/seed/{permisos,tienda}.js`. Backend en puerto 3006.
- `db/` — `01_sesiones.sql` (tabla `usuarios.sesiones`) **aplicada** contra `maxan_db_dev`.
- `README v1.md` — Versión anterior, obsoleta; la fuente es `README.md`.
- `deploy.sh` — Deploy en servidor (pull + crear red + up --build + prune).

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

**Dockerfiles**: backend prod multi-stage `node:20-alpine` (no-root, healthcheck `/health`), backend dev `node:20-alpine` + nodemon; frontend prod builder node → `nginx:alpine` + `nginx.conf` (proxy `/api/` → `http://auth-backend:3006/api/`, SPA fallback), frontend dev Vite con HMR. `.dockerignore` en ambos.

## Arquitectura SSO
- Auth emite JWT firmados con el **mismo `JWT_SECRET`** de producción del ERP → el ERP valida tokens sin cambios en su middleware.
- Sesión centralizada vía **cookie httpOnly en `.maxansistemas.com`** (`Secure`, `SameSite=None`) → un login/logout vale para todas las apps.
- Misma **PostgreSQL del ERP**, schema `usuarios` → sin duplicación de datos.

### Flujo de login (SSO por redirect)
1. SPA del ERP sin sesión → redirige a `auth.maxansistemas.com/login?app=erp&redirect=...`.
2. Auth valida credenciales → setea cookie de sesión → redirige a la app original.
3. La app llama `auth.maxansistemas.com/api/auth/session` con `credentials: include` → recibe JWT + perfil (mismo formato que el ERP) → lo guarda en localStorage y opera igual que hoy.
4. Cada request del ERP sigue validando el JWT con su middleware `authenticate` (sin cambios).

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
| `POST` | `/api/auth/change-password` | Bearer JWT | Cambiar contraseña |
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
- **Estado**: Backend Fase 2 y Frontend Fase 3 completados y probados contra la BD dev real (login 200 + cookie, session, logout + revocación 401, register 201/409). Repo git de maxan-auth inicializado: ramas **`main`** (producción) y **`develop`** (pruebas), 2 commits (`abab048`, `c9c979f`). maxan-erp **pusheado** (`a04aafe`: red `maxan_shared` + deploy + puerto dev). Config de producción endurecida: `JWT_SECRET` obligatorio en prod (`config/auth.js` lanza error y `docker-compose.prod.yml` exige `${JWT_SECRET:?}`) y `deploy.sh` con validación de compose + backup BD + `git pull --ff-only` + health check con rollback sugerido. Stack dev Docker levantado (`maxan-auth-backend-dev` 3006, `maxan-auth-frontend-dev` 5175) con flujo completo re-probado.
- **Usuario de prueba creado en dev**: `cliente.prueba@test.com` / `secreto123` (empresa "Clientes Web", rol "Cliente Tienda", permisos `tienda.perfil`, `tienda.pedidos`).
- **Detalle clave**: el backend requiere `app.locals.pool` (ya seteado en `index.js`); sin él los controllers fallan con "Cannot read properties of undefined".
- **Pendientes**:
  1. Repo GitHub: crear **vacío** `github.com/Abenthan/maxan-auth.git` → `git remote add origin <url>` + `git push -u origin main` + `git push -u origin develop` (pendiente hasta que exista el repo; `gh` CLI no instalado).
  2. Servidor: crear red `docker network create maxan_shared`, recrear postgres del ERP en ella, crear `~/maxan-auth/.env.prod` con `JWT_SECRET` **real idéntico al ERP** + `DB_USER/DB_PASSWORD/DB_NAME`, aplicar `db/01_sesiones.sql`, y ejecutar `bash deploy.sh` (requiere deploy key read-only del repo). Verificar https://auth.maxansistemas.com/health + login real.
  3. Fase 4 — Integración ERP (flag `AUTH_DELEGATED`) y luego Tienda/Ecosistema.
- **Envío del JWT**: en `credentials` de cookie, nunca en query string (evita fugas en logs/referer).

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
