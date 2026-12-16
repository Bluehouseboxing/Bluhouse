# Despliegue gratuito (Netlify + Render + Neon)

Cómo poner la plataforma en internet sin pagar hosting. El proyecto también sigue listo para Vercel + Railway
(`frontend/vercel.json`, `backend/railway.json`); esta guía es la alternativa de costo cero.

| Pieza | Dónde | Archivo que lo describe | Costo |
|---|---|---|---|
| Sitio público (`web/`) | Netlify | `web/netlify.toml` | 0 |
| Aplicativo interno (`frontend/`) | Netlify (segundo sitio) | `frontend/netlify.toml` | 0 |
| API (`backend/`) | Render, plan Free | `render.yaml` | 0 |
| Base de datos | Neon, plan Free | — | 0 |
| Comprobantes de pago | Cloudflare R2 | — | 0 (10 GB) |
| Motor de WhatsApp | VM de Oracle Always Free o un PC del club | `docker-compose.whatsapp.yml` | 0 |
| Mantener la API despierta | cron-job.org | — | 0 |

Cuentas necesarias: GitHub (ya existe), [Neon](https://neon.com), [Render](https://render.com), [Netlify](https://www.netlify.com),
[Cloudflare](https://dash.cloudflare.com) y [cron-job.org](https://cron-job.org). Todas permiten entrar con la cuenta de GitHub.

## 1. Base de datos en Neon

1. Crea un proyecto (región **US East**, la más cercana a Colombia) con una base llamada `bluehouse`.
2. Copia la cadena de conexión tal como la muestra Neon (`postgresql://…?sslmode=require&channel_binding=require`).
   La API la acepta sin cambios: la convierte sola al formato de su driver.

Neon apaga el cómputo tras 5 minutos sin uso; la primera consulta después tarda uno o dos segundos. Los datos no se
borran.

## 2. API en Render

1. Render → **New → Blueprint** → elige el repositorio. Render lee `render.yaml` y crea el servicio `bluehouse-api`.
2. Te pedirá los valores que no van en el repositorio:
   - `DATABASE_URL`: la cadena de Neon.
   - `CORS_ORIGINS`: la URL del aplicativo en Netlify. Si todavía no existe, pon `https://pendiente` y edítala en el paso 4.
   - `R2_*`: déjalos vacíos hasta tener R2 (paso 6). **Hasta entonces no aceptes comprobantes:** el disco de Render se
     borra en cada despliegue y los archivos subidos se perderían.
3. Espera el primer despliegue (instala dependencias y corre las migraciones). Comprueba `https://<tu-api>.onrender.com/health`.
4. Crea el administrador desde tu computador, con Docker, apuntando a Neon:

   ```bash
   docker compose up -d db
   docker compose run --rm -e DATABASE_URL='<cadena de Neon>' -e SEED_ADMIN_PASSWORD='una-clave-de-12-o-mas' api python -m app.seed
   ```

   Esto crea el club, los planes reales y el usuario administrador (teléfono `+573058166733`, o `SEED_ADMIN_PHONE`).
   No corras `seed_dev` contra Neon: son datos de prueba y además se niega a hacerlo.

`SECRET_KEY` y `WHATSAPP_INTERNAL_WEBHOOK_SECRET` los genera Render; los necesitarás en el paso 7 (Render → tu
servicio → Environment).

## 3. Aplicativo interno en Netlify

1. Netlify → **Add new site → Import an existing project** → GitHub → el repositorio.
2. **Base directory**: `frontend`. El resto lo toma de `frontend/netlify.toml`.
3. Variables de entorno: `VITE_API_URL` = `/api/v1` y `API_ORIGIN` = `https://<tu-api>.onrender.com` (sin barra final).
4. Despliega. El aplicativo queda en `https://<nombre>.netlify.app`.

Por qué `/api/v1` y no la URL de Render: el aplicativo llama a `/api/…` en su propio dominio y Netlify reenvía la
llamada a la API. Así la cookie de sesión pertenece al mismo sitio y el login funciona también en Safari e iPhone, que
bloquean cookies entre dominios distintos. Por eso `render.yaml` fija `TRUSTED_PROXY_HOPS=2` (Netlify y Render).

## 4. Cerrar el círculo en Render

En Render → `bluehouse-api` → Environment: `CORS_ORIGINS` = `https://<nombre>.netlify.app`. Guarda; Render redespliega.

## 5. Sitio público en Netlify

Segundo sitio desde el mismo repositorio, **Base directory** `web`. Variable: `API_URL` = `https://<tu-api>.onrender.com`.
`NEXT_PUBLIC_SITE_URL` es opcional: sin ella el sitio usa la URL que Netlify le asigna; cuando haya dominio propio, ponla.

## 6. Comprobantes de pago en Cloudflare R2

1. Cloudflare → R2 → crea el bucket `bluehouse-comprobantes`.
2. R2 → Manage API tokens → token con permiso **Object Read & Write** sobre ese bucket.
3. En Render, completa `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y `R2_BUCKET`.

## 7. Motor de WhatsApp

Necesita un proceso encendido todo el tiempo; ningún plan gratuito "sin servidor" lo soporta. Dos opciones:

- Una VM **Oracle Cloud Always Free** (Ubuntu, forma `VM.Standard.A1.Flex`). Ojo: en 2026 Oracle redujo esos límites y a
  veces responde "sin capacidad"; puede tocar reintentar otro día o en otra región.
- Un computador del club con Docker, que quede encendido. Ventaja: el QR de vinculación queda a la mano.

En cualquiera de los dos:

```bash
git clone https://github.com/Bluehouseboxing/Bluhouse.git && cd Bluhouse
cp whatsapp-engine/.env.example whatsapp-engine/.env    # y completar:
#   DATABASE_URL = la cadena de Neon (el motor la acepta con sslmode=require)
#   SECRET_KEY y WHATSAPP_INTERNAL_WEBHOOK_SECRET = EXACTAMENTE los de Render (Environment del servicio)
#   FASTAPI_WEBHOOK_URL = https://<tu-api>.onrender.com/api/v1/webhooks/whatsapp
docker compose -f docker-compose.whatsapp.yml up -d --build
docker compose -f docker-compose.whatsapp.yml logs -f whatsapp     # muestra el QR: escanéalo desde el WhatsApp del club
```

No hace falta abrir puertos: el motor lee la cola de mensajes en Postgres y llama a la API hacia afuera. La sesión
queda cifrada en la base, así que si el equipo se reinicia vuelve a conectar sin escanear de nuevo.

## 8. Que la API no se duerma

Render Free apaga el servicio tras 15 minutos sin visitas y tarda cerca de un minuto en despertar. Para evitarlo:
cron-job.org → nuevo trabajo → `GET https://<tu-api>.onrender.com/health` cada 10 minutos. El plan Free de Render da
750 horas de instancia al mes: alcanza para mantener **un** servicio encendido todo el mes.

## Límites a tener en cuenta

- **Netlify Free** (cuentas creadas desde septiembre de 2025): 300 créditos al mes compartidos por los dos sitios;
  cada despliegue a producción cuesta 15 y cada GB de tráfico 20. Con el sitio terminado, unos 5 despliegues y 7 GB
  al mes caben; si se agota, el primer alivio es servir los videos (`web/public/media`, ~10 MB) desde un bucket
  público de R2.
- **Render Free**: 512 MB de RAM, sin acceso por consola; por eso el administrador se crea desde tu computador.
- **Neon Free**: 0,5 GB de almacenamiento y 100 horas de cómputo al mes; de sobra para un club.
- **Dominio propio**: no es gratis (10 a 15 USD al año). Al tenerlo: dominio en los dos sitios de Netlify,
  `NEXT_PUBLIC_SITE_URL` en el sitio público y `CORS_ORIGINS` en Render.
- Antes de operar con dinero real: claves fuertes en cada cuenta y verificación en dos pasos activa en el administrador
  (`REQUIRE_ADMIN_MFA=true` ya está en `render.yaml`).
