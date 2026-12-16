# Blue House Boxing

Monorepo del club: sitio público, aplicativo interno (ERP) y API.

| Carpeta | Qué es | Stack | Despliegue |
|---|---|---|---|
| `web/` | Sitio público (SEO, captación) | Next.js 16, Tailwind 4 | Vercel (root dir `web`) |
| `frontend/` | Aplicativo interno: alumnos, clases, reservas, finanzas, CRM | Vite, React 18, Tailwind 3 | Vercel (otro proyecto, subdominio `app.`) |
| `backend/` | API REST multi-tenant | FastAPI, SQLAlchemy async, Postgres | Railway |
| `whatsapp-engine/` | Puente WhatsApp ↔ cola de trabajos | Node 20+, Baileys | Railway (Docker) |

Alternativa de hosting sin costo (Netlify + Render + Neon): [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

Marca oficial: `#0e1264` · `#0053cc` · `#019eff`, Barlow Condensed + Barlow (logos vectoriales en `web/public/brand`).

## Entorno local (datos reales, sin demo)

El sistema ya no usa modo demo: el ERP habla con la API y la API con Postgres, también en local.

```bash
scripts/dev-db.sh start                       # Postgres en localhost:5544, base bluehouse_dev (datos en ~/.local/share/bluehouse-pg)
cd backend
.venv/bin/alembic upgrade head                # crea las tablas
SEED_ADMIN_PASSWORD='elige-una-clave-larga' .venv/bin/python -m app.seed   # tenant, planes reales y tu usuario administrador
.venv/bin/uvicorn app.main:app --port 8000    # API
cd ../frontend && npm run dev                 # ERP en http://localhost:5173
cd ../web && npm run dev                      # sitio público en http://localhost:3000
```

Entra al ERP con el teléfono `+573058166733` (o `SEED_ADMIN_PHONE`) y la clave que pusiste en el seed. `scripts/dev-db.sh stop` apaga la base.

### Con Docker (Windows, Mac o Linux sin Postgres ni Python instalados)

```bash
docker compose up -d --build                                                            # Postgres (5544) + API (8000)
docker compose exec -e SEED_ADMIN_PASSWORD='elige-una-clave-larga' api python -m app.seed
docker compose exec api python -m app.seed_dev                                          # datos de ejemplo (solo local)
docker compose exec -e DEV_PASSWORD='12345678' api python -m app.dev_set_password       # una clave para las cuentas de prueba
cd frontend && npm run dev                                                              # ERP en http://localhost:5173
```

`docker compose down` apaga todo; los datos quedan en el volumen `pgdata`. La API comparte la red del contenedor de
Postgres para que `DATABASE_URL` apunte a `localhost` (requisito de `seed_dev` y `dev_set_password`).

### Datos de desarrollo (solo local)

Una interfaz vacía engaña: para ver y probar el ERP con vida, `backend/app/seed_dev.py` crea alumnos, clases con
asistencias, pagos (aprobados y pendientes con comprobante), leads y eventos de ejemplo. Se niega a correr si la base no
es `localhost`, marca todo con `@dev.bluehouse.local` y `--reset` borra solo eso. La clave de las cuentas de prueba
(entrenador, socio, alumno) queda en `backend/.dev-credentials` (ignorado por git) y nunca se imprime.

```bash
cd backend && .venv/bin/python -m app.seed_dev          # crear
cd backend && .venv/bin/python -m app.seed_dev --reset  # borrar lo de desarrollo y recrearlo
```

## Pruebas

```bash
# Sitio público: e2e + accesibilidad (axe) + SEO, en desktop y móvil
cd web && npm ci && npx playwright install chromium && npm run test:e2e
#   (o reutilizando el Chromium del sistema: CHROME_PATH=/usr/bin/chromium npm run test:e2e)

# ERP
cd frontend && npm ci && npm run typecheck && npm test && npm run build

# API: necesita Postgres real (usa FOR UPDATE, enums y ARRAY; no SQLite)
cd backend && pip install -r requirements-dev.txt
TEST_DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/bh_test pytest

# WhatsApp engine
cd whatsapp-engine && npm test
```

`.github/workflows/ci.yml` corre todo en cada push y pull request.

## Variables de entorno clave

- `web`: `NEXT_PUBLIC_SITE_URL` (obligatoria en producción: el build falla sin ella) y `API_URL` (URL de la API; precios,
  horarios y formulario de clase de prueba; sin ella el sitio usa el contenido estático).
- `frontend`: `VITE_API_URL`; `VITE_DEMO_MODE` solo `true` en desarrollo (por defecto apagado: la UI nunca inventa datos).
- `backend`: `SECRET_KEY`, `DATABASE_URL`, `WHATSAPP_INTERNAL_WEBHOOK_SECRET`, `CORS_ORIGINS`,
  `TRUST_PROXY_HEADERS=true` en Railway solo tras verificar qué cabecera `X-Forwarded-For` agrega su proxy
  (rate limit y audit log usan la IP real); `ENABLE_DOCS=true` solo en desarrollo (por defecto `/docs` está oculto).
- Primer administrador: `SEED_ADMIN_PASSWORD='…' python -m app.seed` (no hay contraseña por defecto).

Pendientes priorizados de las auditorías: [`docs/ROADMAP.md`](docs/ROADMAP.md).
