# Entrega del proyecto (para quien lo continúa)

## Qué recibes
La carpeta completa del proyecto **con su historial de git** (`.git` va dentro: cada commit viaja con los archivos; abre una
terminal en la carpeta y corre `git log --oneline` para verlo). Rama de trabajo: `feat/web-publico-nextjs`.

**No incluye** (se regeneran o son secretos): `node_modules/`, `backend/.venv/`, `web/.next/`, `frontend/dist/`,
`backend/.env` y `backend/.dev-credentials`. La carpeta `Archivos /` (logos y fotos originales del cliente, ~50 MB) viene
en el zip pero **no está en git** a propósito.

## Primeros pasos (Linux/Mac)
```bash
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env                 # completa SECRET_KEY, DATABASE_URL, WHATSAPP_INTERNAL_WEBHOOK_SECRET; deja LOCAL_STORAGE_DIR
cd .. && scripts/dev-db.sh start     # Postgres local (toma los datos de backend/.env)
cd backend && .venv/bin/alembic upgrade head
SEED_ADMIN_PASSWORD='una-clave-de-12+' .venv/bin/python -m app.seed
.venv/bin/python -m app.seed_dev     # datos de ejemplo (42 alumnos, clases, pagos...) SOLO local
cd ../frontend && npm ci && npm run dev    # ERP        http://localhost:5173
cd ../web && npm ci && npm run dev         # web        http://localhost:3000   (API_URL en web/.env.local)
```
El resto (pruebas, CI, despliegue) está en `README.md`. El plan de trabajo priorizado está en `docs/ROADMAP.md`.

## Contraseñas
- Cuentas de desarrollo: una sola clave para todas con `DEV_PASSWORD='12345678' python -m app.dev_set_password`
  (solo corre contra `localhost`). El login exige mínimo 8 caracteres.
- Perdiste la del admin: `ADMIN_NEW_PASSWORD='...' python -m app.reset_admin_password`.
- **Antes de publicar:** claves fuertes y únicas en cada cuenta real y MFA activo en el admin (sin MFA no puede aprobar
  pagos ni cerrar el mes; `REQUIRE_ADMIN_MFA=false` solo para desarrollo).

## Estado
Pruebas: backend 102 (Postgres real), ERP 61 (Vitest), web 170 (Playwright). Pendientes y decisiones del cliente en
`docs/ROADMAP.md` (política de privacidad por revisar, R2 en Railway, `API_URL` en Vercel, fotos originales, etc.).
