# Pendientes priorizados (de las auditorías de seguridad, accesibilidad y producto)

Lo ya corregido está cubierto por pruebas automáticas. Esto es lo que **falta**, en orden.

## Hallazgos de la revisión de seguridad que requieren decisión del club (backend)
- **Pagar un plan distinto extiende la membresía vigente** sin cambiar su plan (`services/finance.py`
  `_extend_or_create_membership`): quien tiene un plan ilimitado y paga un bono de 1 entrenamiento extiende el
  ilimitado; quien tiene un bono y compra un ilimitado sigue limitado. Definir la regla (¿crear una membresía nueva?
  ¿rechazar bonos con ilimitado vigente?).
- **`enrolled_programs` está vacío para todos** (el registro no lo llena), así que la regla “solo reservas clases de tu
  programa” hoy no se aplica a nadie. Poblarlo al aprobar el pago (derivado del plan) y, para Kids, negar por defecto.
- **IP real tras Railway:** `client_ip` toma la última entrada de `X-Forwarded-For` solo con `TRUST_PROXY_HEADERS=true`.
  Verificar en Railway qué cabecera agrega el edge antes de activarla; el audit log ya usa la misma función.
- `media_file_key` va directo a Baileys como URL: si algún día lo controla un usuario, validar `https` y lista de hosts.
- `amount_cents` sin tope superior en el formulario de pagos (un valor > 2^63 da 500).

## Antes de usar el ERP con dinero real (backend)
1. **Pagos — hecho:** pagador y plan validados contra el club, huella SHA-256 de los píxeles (la misma captura no sirve
   para dos pagos; un rechazo la libera), `Idempotency-Key` contra el doble envío, tope de 50 millones de pesos.
   **Hecho también:** el alumno sube su comprobante desde “Mis pagos” (imagen reducida en el navegador, clave de
   idempotencia por intento) y ve si está en revisión, aprobado o rechazado con el motivo (`GET /finance/payments/mine`).
   **Falta decidir:** si el monto debe igualar el precio del plan (hoy el admin ve la diferencia y decide).
2. **Comprobantes — hecho:** lectura con tope (413), decodificado y re-codificado con Pillow (sin EXIF/GPS, bombas de
   descompresión, polyglots), subida fuera del event loop, 503 si no hay almacenamiento, y el admin VE la imagen antes de
   aprobar (`GET /finance/payments/{id}/proof`, solo SUPERADMIN, `no-store`). Para desarrollo: `LOCAL_STORAGE_DIR`.
   **Falta:** configurar R2 real en Railway y probar la subida/lectura contra él (solo se probó con disco local).
3. **Autenticación — hecho:** mismo tiempo de respuesta con teléfono inexistente, bloqueo de cuenta (5 fallos → 15 min),
   anti-replay de TOTP, secreto TOTP cifrado (clave derivada con HKDF), activar MFA y cambiar clave desde el Perfil,
   cerrar sesión / cambiar clave revoca los tokens (`token_version`), y el SUPERADMIN sin MFA no puede aprobar pagos ni
   cerrar el mes (`REQUIRE_ADMIN_MFA`). **Falta:** detección de reuso del refresh token (hoy se revoca por versión, no por
   token), códigos de recuperación de MFA (si se pierde el teléfono hay que resetear en la base), desactivar MFA, y que
   “falta el código MFA” no confirme que la clave era correcta.
4. **Tenant:** resolver el tenant desde el usuario (no “el primer tenant” en caché global); validar tenant en todos los
   FK (`coach_id`, `buyer_user_id`, joins de finanzas); considerar RLS en Postgres.
5. **Concurrencia:** bloquear siempre `ClassSession` antes que `Booking` (hoy cancelar y promover a la vez puede dar
   deadlock); `waitlist_position` con secuencia; índice único parcial (clase, alumno) para reservas activas.
6. **Cierres mensuales:** validar que las participaciones sumen 10000 puntos básicos, ordenar socios, impedir periodos
   solapados y gastos retroactivos en periodos cerrados.
7. **Zona horaria:** las clases ya generadas antes de este cambio se guardaron como UTC; regenerarlas o migrarlas.
   Añadir `UNIQUE(template_id, starts_at)` para que el cron y el botón no dupliquen.
8. **Una `SECRET_KEY` por uso** (JWT, Fernet, HMAC del QR, cifrado de sesión de WhatsApp).
9. **Migraciones:** el `downgrade` de la migración inicial no elimina los tipos ENUM.

## WhatsApp engine
- Corregido: columnas `to_phone_e164` / `text_body` (antes leía columnas inexistentes).
- Falta: `UNIQUE(tenant_id, label)` en `whatsapp_sessions` (el `ON CONFLICT` lo exige), `TENANT_ID` UUID real,
  recuperar jobs `PROCESSING` tras un crash, reconexión que actualice el socket del outbox, no imprimir el QR en logs.

## ERP (frontend)
- **Modo demo retirado:** el login y el selector de roles demo ya no existen y `VITE_DEMO_MODE` está en `false` también en
  desarrollo. Queda código muerto por borrar: `lib/demoData.ts` (se usa aún para los tipos y como valor de respaldo en
  las páginas) y `withDemoFallback`; hay que migrar esos tipos a `types/` y borrar los datos de ejemplo.
- **Hecho:** `useResource` + `LoadError` (carga / error / reintento) en Inicio, Alumnos, CRM, Reservas, Clases, Eventos,
  Finanzas, Auditoría, WhatsApp y Registro. Una API caída ya no se ve como “no hay alumnos”.
- **Hecho:** en modo real no se fabrican datos: campanita vacía, roster y boletas vacíos, calificaciones ocultas.
- **Hecho (paneles reales):** Alumno (`GET /students/me`, `/bookings/me`), Coach (`GET /coaches/me`, clases propias,
  roster + check-in real con `GET /classes/{id}/roster` y `POST /bookings/{id}/check-in`), Socio (`/finance/summary`),
  Perfil y Configuración sin datos de ejemplo. Corregido de paso: el ERP mostraba el dinero **×100** (la API entrega
  centavos; ahora se convierte una vez en `lib/apiTypes.ts`).
- **Hecho:** Reservas reales (elige clase de la lista de 14 días, lista de espera, cancelar con aviso de si se pierde el
  crédito, mensajes de error en español; solo rol Alumno) y notificaciones derivadas (`GET /notifications`: comprobantes,
  leads, alumnos en alerta, vencimientos y horarios sin publicar para el admin; clases de las próximas 24 h para el coach;
  vencimiento y recordatorio de clase para el alumno). “Leído” se guarda por navegador.
- **Falta:** notificaciones por WhatsApp/push (hoy solo se ven con la app abierta), calificaciones de clase, ranking de
  constancia, historial de asistencia del alumno, boletas de eventos (`TicketsModal` vacío en modo real),
  `GET /students/{id}` con detalle y contacto de emergencia en el modal de Alumnos.
- Por borrar cuando lo anterior esté conectado: `lib/demoData.ts` (mover los tipos a `types/`) y `withDemoFallback`.
- Corregido: demo apagado por defecto, aprobación de pagos con confirmación real, sesión expirada, rutas con carga
  diferida, marca oficial, login accesible, service worker network-first.
- Falta: check-in del coach contra `POST /bookings/{id}/check-in` (hoy es local), `GET /bookings/me` y
  `GET /classes/{id}/roster` en el backend, vista agenda móvil “Hoy/Mañana”, barra inferior móvil, focus-trap en
  `Modal`, `<tr>` de alumnos operable con teclado, hook `useResource` con estados de error/reintento, botones de 44 px
  para el coach, vencimientos con enlace `wa.me`, pantalla de cola de comprobantes con la imagen.

## Sitio público
- **Hecho:** OG/Twitter por página, URL de producción segura, caché de medios, menú móvil, contraste, foco, pausa de
  animaciones, JSON-LD, sitemap. **Precios desde la API** (`lib/catalog.ts`, ISR 5 min; el respaldo estático solo se usa si
  la API cae), **/horarios** con las clases reales de los próximos 14 días y cupos (ISR 60 s, hora de Bogotá fija,
  reserva por WhatsApp), **formulario "Agenda tu clase de prueba"** → `POST /public/v1/leads` → lead `WEB_FORM` en el CRM
  (consentimiento Ley 1581 registrado, señuelo anti-bots, sin duplicar el mismo número en 30 días, tope por visitante en el
  puente `/api/lead`), **/privacidad** (borrador) y el titular del hero legible: Big Shoulders (M y N con ranuras finas por dentro, se leían
  "cortadas") se reemplazó por Barlow Condensed, la tipografía oficial de la marca y la misma del ERP.
- **Para publicar:** definir `API_URL` en Vercel (URL de la API en Railway) y `NEXT_PUBLIC_SITE_URL`; en Railway activar
  `TRUST_PROXY_HEADERS` solo tras verificar la cabecera; **un asesor legal debe revisar `/privacidad`** (razón social/NIT,
  plazo de conservación, canal formal de reclamos) y confirmar el texto de menores/imágenes; Google Business Profile +
  Search Console; autorización de los padres para imágenes de niños; fotos reales de los entrenadores; analítica sin
  cookies con evento de clic en WhatsApp.
- **Después:** páginas locales (`/entrenadores`, boxeo para mujeres/principiantes), reseñas reales de Google, blog,
  videos horizontales 1080p y fotos originales (las actuales son de WhatsApp, 576×1024), reserva directa desde la web
  (hoy el CTA es WhatsApp porque reservar exige cuenta y membresía).

## Diseño del ERP (lenguaje compartido con la web)
- Hecho: venda de 4 colores como firma (sidebar, barra inferior móvil, login, subrayado de títulos), `page-title`,
  `eyebrow` y `num` (cifras condensadas) en `styles/index.css`, tokens `--ink/--muted/--line/--venda-*`, `Card` con barra
  de acento recta, ilustraciones de estado vacío (`ui/illustrations.tsx` + `EmptyState`), barra inferior móvil por rol
  (`BottomNav`), login con la frase de marca. Se quitaron los emojis de los títulos.
- Falta: reemplazar los emojis de los filtros de programa del calendario por puntos de color, ilustraciones para CRM y
  notificaciones, modo impresión de reportes con la marca, y revisar contraste AA de los chips de color (`IconChip`).

## Contenido del club traído del repo `bluehouse` (7 dic 2026)
- **Edad del programa Kids:** la lista de precios (20/11) dice 6 a 12 años; el texto que envió el club (4/12) dice 6 a 10.
  El sitio mantiene 6 a 12 hasta que el club confirme.
- Pedir los videos originales: los clips nuevos (`golden-gloves`, `competencia`, `bets-force`, `bets-titan`, `bets-fusion`)
  salen de archivos recomprimidos por WhatsApp (576x1024).
- El formulario ahora pregunta "¿Cómo supiste de nosotros?" y la API lo guarda en las notas del lead (`source`); falta
  mostrarlo como columna/filtro en el CRM del ERP.
- Precios de la tienda: solo el uniforme ($250.000) está confirmado; el resto se pregunta por WhatsApp.
