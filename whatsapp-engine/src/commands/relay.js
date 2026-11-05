'use strict';

/**
 * Este servicio nunca decide lógica de negocio: cuando llega un mensaje de
 * un cliente por WhatsApp, lo reenvía tal cual al webhook de FastAPI, que es
 * quien decide qué responder (si corresponde). Un fallo de red hacia FastAPI
 * nunca debe tumbar la conexión de WhatsApp, por eso todo error se loguea y
 * se traga aquí.
 */
async function forwardInboundToFastAPI(payload) {
  const url = process.env.FASTAPI_WEBHOOK_URL;
  const secret = process.env.WHATSAPP_INTERNAL_WEBHOOK_SECRET || '';

  if (!url) {
    console.error('[relay] FASTAPI_WEBHOOK_URL no está configurada, se descarta el mensaje entrante');
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Webhook-Secret': secret
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) {
      console.error(`[relay] FastAPI respondió ${response.status} al webhook de WhatsApp`);
    }
  } catch (err) {
    console.error('[relay] no se pudo reenviar el mensaje entrante a FastAPI:', err.message);
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { forwardInboundToFastAPI };
