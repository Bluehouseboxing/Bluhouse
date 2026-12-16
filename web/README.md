# Blue House Boxing — sitio público

Next.js 16 (App Router) + Tailwind 4. Páginas 100 % estáticas, casi sin JavaScript en el cliente.
El ERP (`../frontend`) sigue siendo una app aparte; este sitio es solo la parte pública.

## Desarrollo

```bash
cd web
npm install
cp .env.example .env.local   # ajusta NEXT_PUBLIC_SITE_URL
npm run dev                  # http://localhost:3000
npm run build && npm start   # build de producción
```

## Despliegue (Vercel)

1. Importa el repo en Vercel y fija **Root Directory = `web`**.
2. Variables de entorno: `NEXT_PUBLIC_SITE_URL=https://tu-dominio.com` (canonical, sitemap, Open Graph, JSON-LD) y
   `API_URL=https://tu-api.up.railway.app` (precios, horarios y formulario; solo servidor. Si no responde, el sitio usa
   los precios de `src/lib/site.ts` y muestra el aviso de horarios por WhatsApp).
3. Conecta el dominio. El sitemap queda en `/sitemap.xml` y el robots en `/robots.txt`.

## Dónde editar contenido

Todo el contenido de negocio vive en `src/lib/site.ts`: precios, programas, equipo, FAQ, WhatsApp, dirección, y el
bloque "Contenido del club" al final (texto de Golden Gloves, equipo de competencia, los tres formatos de BETS, el
horario semanal por salón, la historia y la tienda, tal como lo entregó el club el 4/12/2026).
Cada precio sale de la lista oficial del club; al cambiar un valor se actualizan cards, JSON-LD y mensajes de WhatsApp.

## Medios

`public/media/*.mp4` son clips de 1 a 2 MB (sin audio, H.264) con póster `<nombre>-poster.webp`; `clip(nombre)` en
`src/lib/site.ts` arma las dos rutas. Hoy salen de videos de WhatsApp:
**verticales de 576×1024** (el archivo trae rotación en metadatos), así que están a resolución nativa, sin agrandar.
El hero va a pantalla completa en móvil y desktop (en desktop se recorta y agranda, por eso lleva degradado y trama para disimular la suavidad).
Cuando lleguen originales en 1080p o más, re-codifica con ffmpeg, por ejemplo:

```bash
ffmpeg -ss 14 -t 10 -i original.mp4 -an -c:v libx264 -crf 24 -preset slow -profile:v high -movflags +faststart -pix_fmt yuv420p public/media/hero.mp4
```

Con footage **horizontal** 1080p se puede volver a un hero a pantalla completa en desktop.

## Pendiente / fase 2

- Leer planes, horarios y cupos reales desde la API de Railway (`NEXT_PUBLIC_API_URL`) con ISR.
- Horarios por clase (hoy se confirman por WhatsApp).
- Fotos y bios de los entrenadores; reseñas reales de alumnos.
- Perfil de Google Business y Search Console.
