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
2. Variable de entorno: `NEXT_PUBLIC_SITE_URL=https://tu-dominio.com` (canonical, sitemap, Open Graph, JSON-LD).
3. Conecta el dominio. El sitemap queda en `/sitemap.xml` y el robots en `/robots.txt`.

## Dónde editar contenido

Todo el contenido de negocio vive en `src/lib/site.ts`: precios, programas, equipo, FAQ, WhatsApp, dirección.
Cada precio sale de la lista oficial del club; al cambiar un valor se actualizan cards, JSON-LD y mensajes de WhatsApp.

## Medios

`public/media/*.mp4` son clips de ~0,6–1,2 MB (sin audio, H.264) con póster `.webp`. Reemplázalos por los originales
(no los comprimidos de WhatsApp) y re-codifica con ffmpeg, por ejemplo:

```bash
ffmpeg -ss 14 -t 10 -i original.mp4 -an -vf "scale=854:-2,fps=24" -c:v libx264 -crf 28 -preset slow -movflags +faststart -pix_fmt yuv420p public/media/hero.mp4
```

## Pendiente / fase 2

- Leer planes, horarios y cupos reales desde la API de Railway (`NEXT_PUBLIC_API_URL`) con ISR.
- Horarios por clase (hoy se confirman por WhatsApp).
- Fotos y bios de los entrenadores; reseñas reales de alumnos.
- Perfil de Google Business y Search Console.
