# MarketingHub AI — App Web (`apps/web`)

Aplicación **Next.js (App Router)** que sirve la landing pública, el portal de clientes (`/portal`), el panel de agencia (`/admin`), la consola de plataforma (`/superadmin`) y la API (`/api/*`). Persistencia con **Prisma** sobre **PostgreSQL (Supabase)** y autenticación propia por sesión.

> La documentación completa (arquitectura, roles, autenticación, roadmap) está en el [README raíz del repositorio](../../README.md).

## Puesta en marcha

Requisitos: Node.js 20+ y una base de datos PostgreSQL.

```bash
# Desde apps/web
npm install
cp .env.example .env     # completa DATABASE_URL, DIRECT_URL, SESSION_SECRET y SEED_*
npx prisma migrate dev   # aplica el esquema
npm run db:seed          # datos y cuentas de prueba (solo desarrollo)
npm run dev              # http://localhost:3000
```

El login está en `/login`. Según el rol, tras autenticarte se redirige a `/superadmin` (SUPERADMIN), `/admin` (OWNER/ADMIN/MEMBER) o `/portal` (CLIENT).

## Variables de entorno

Define en `.env` (no se versiona), usando `.env.example` como plantilla. **No incluyas credenciales reales.**

| Variable | Descripción |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL en runtime (Supabase: pooler, puerto `6543`). |
| `DIRECT_URL` | Conexión directa para migraciones de Prisma (Supabase: puerto `5432`). |
| `SESSION_SECRET` | Secreto para derivar los tokens de sesión. |
| `SEED_SUPERADMIN_EMAIL` / `SEED_SUPERADMIN_PASSWORD` | Cuenta `SUPERADMIN` de prueba (solo seed). |
| `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` | Cuenta `OWNER` de prueba (solo seed). |
| `SEED_CLIENT_EMAIL` / `SEED_CLIENT_PASSWORD` | Cuenta `CLIENT` de prueba (solo seed). |

Genera el secreto con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## Scripts

| Script | Acción |
| :--- | :--- |
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` / `npm start` | Build y arranque de producción. |
| `npm run db:seed` | Seed de desarrollo (idempotente; no corre con `NODE_ENV=production`). |
| `npm run lint` | Linter. |
