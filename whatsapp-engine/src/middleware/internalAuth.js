'use strict';

const crypto = require('crypto');

/**
 * Protege todas las rutas /internal/*: aunque el servicio solo escuche en la
 * red privada de Railway, cualquier otro servicio de ese mismo proyecto
 * (o un atacante que llegue a esa red) podría llamarlo si no exigimos este
 * secreto compartido con FastAPI.
 *
 * Comparación con crypto.timingSafeEqual para no filtrar por timing cuánto
 * coincide el secreto recibido; timingSafeEqual exige buffers de igual
 * longitud, así que primero igualamos longitudes (si difieren, ya sabemos
 * que no coincide, pero igual ejecutamos una comparación de longitud fija
 * para no tener un camino "rápido" obviamente distinto).
 */
function requireInternalSecret(req, res, next) {
  const expected = process.env.WHATSAPP_INTERNAL_WEBHOOK_SECRET || '';
  const received = req.get('x-internal-webhook-secret') || '';

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(received, 'utf8');

  let isValid = false;
  if (expectedBuf.length > 0 && expectedBuf.length === receivedBuf.length) {
    isValid = crypto.timingSafeEqual(expectedBuf, receivedBuf);
  } else {
    // Longitudes distintas (o secreto no configurado): comparamos contra sí
    // mismo para mantener un costo similar y luego descartamos.
    crypto.timingSafeEqual(expectedBuf, expectedBuf);
  }

  if (!isValid) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  return next();
}

module.exports = { requireInternalSecret };
