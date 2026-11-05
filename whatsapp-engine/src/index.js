'use strict';

require('dotenv').config();

const express = require('express');
const { Pool } = require('pg');
const qrcode = require('qrcode');
const {
  default: makeWASocket,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const { useExternalAuthState } = require('./baileys/session');
const { requireInternalSecret } = require('./middleware/internalAuth');
const { forwardInboundToFastAPI } = require('./commands/relay');
const { startOutboxWorker } = require('./queue/outbox');

// Por ahora un solo tenant (un número de WhatsApp del gimnasio). Si en el
// futuro cada sede/tenant tiene su propio número, esto se vuelve una lista y
// se levanta un socket de Baileys por tenant.
const TENANT_ID = process.env.WHATSAPP_TENANT_ID || 'default';

const pgPool = new Pool({ connectionString: process.env.DATABASE_URL });

// Estado en memoria del proceso, consumido por GET /internal/status y
// GET /internal/qr. No se persiste porque es solo para que el panel admin
// muestre si hay que escanear un QR o si ya está conectado.
const connectionState = {
  status: 'starting', // starting | qr_pending | open | close | reconnecting
  qrDataUrl: null,
  lastConnectedAt: null
};

async function updateSessionConnectionFlag(isConnected) {
  try {
    await pgPool.query(
      `UPDATE whatsapp_sessions
          SET is_connected = $1,
              last_connected_at = CASE WHEN $1 THEN NOW() ELSE last_connected_at END
        WHERE tenant_id = $2 AND label = 'primary'`,
      [isConnected, TENANT_ID]
    );
  } catch (err) {
    // No tumbamos el proceso de WhatsApp por un hiccup de Postgres al
    // actualizar un flag informativo.
    console.error('[index] no se pudo actualizar is_connected en whatsapp_sessions:', err.message);
  }
}

async function startBaileys() {
  const { state, saveCreds } = await useExternalAuthState(pgPool, TENANT_ID);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    // Sin Puppeteer/Chromium: Baileys habla el protocolo de WhatsApp Web
    // directo por WebSocket, por eso el footprint de RAM es tan bajo.
    printQRInTerminal: false,
    syncFullHistory: false
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      connectionState.status = 'qr_pending';
      connectionState.qrDataUrl = await qrcode.toDataURL(qr);
      console.log('[baileys] QR actualizado, escanear desde el panel admin o la consola:');
      console.log(qr);
    }

    if (connection === 'open') {
      connectionState.status = 'open';
      connectionState.qrDataUrl = null;
      connectionState.lastConnectedAt = new Date().toISOString();
      console.log('[baileys] conexión abierta con WhatsApp');
      await updateSessionConnectionFlag(true);
    }

    if (connection === 'close') {
      connectionState.status = 'close';
      await updateSessionConnectionFlag(false);
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      console.log(`[baileys] conexión cerrada (statusCode=${statusCode}, loggedOut=${loggedOut})`);

      if (loggedOut) {
        // Sesión invalidada desde el teléfono: no tiene sentido reintentar
        // con las mismas credenciales, hay que pedir un QR nuevo.
        console.error('[baileys] sesión deslogueada, hace falta vincular de nuevo (nuevo QR)');
      } else {
        connectionState.status = 'reconnecting';
        setTimeout(() => {
          startBaileys().catch((err) => console.error('[baileys] fallo al reconectar:', err.message));
        }, 5000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const message of messages) {
      if (!message.message || message.key.fromMe) continue;

      const from = message.key.remoteJid;
      const text =
        message.message.conversation ||
        message.message.extendedTextMessage?.text ||
        message.message.imageMessage?.caption ||
        null;

      const hasImage = Boolean(message.message.imageMessage);

      // Relay simple: este servicio no decide la respuesta, solo reenvía a
      // FastAPI con lo mínimo para que el backend decida qué hacer.
      await forwardInboundToFastAPI({
        tenantId: TENANT_ID,
        from,
        type: hasImage ? 'image' : 'text',
        text,
        // TODO: si FastAPI necesita el binario de la imagen, descargarla
        // aquí con downloadMediaMessage de Baileys y mandarla en base64;
        // por ahora solo se reenvía el texto/caption para no inflar el
        // payload del webhook.
        messageId: message.key.id
      });
    }
  });

  return sock;
}

function startInternalServer(sock) {
  const app = express();
  app.use(express.json());

  const internalRouter = express.Router();
  internalRouter.use(requireInternalSecret);

  internalRouter.get('/status', (req, res) => {
    res.json({
      tenantId: TENANT_ID,
      status: connectionState.status,
      lastConnectedAt: connectionState.lastConnectedAt
    });
  });

  internalRouter.get('/qr', (req, res) => {
    if (!connectionState.qrDataUrl) {
      return res.status(404).json({ error: 'no_qr_pending' });
    }
    res.json({ qrDataUrl: connectionState.qrDataUrl });
  });

  internalRouter.post('/send-message', async (req, res) => {
    const { jid, text } = req.body || {};
    if (!jid || !text) {
      return res.status(400).json({ error: 'jid y text son requeridos' });
    }
    try {
      // Envío directo bajo demanda (no pasa por whatsapp_job_queue), para
      // casos puntuales desde el panel admin. Los envíos masivos/programados
      // (recordatorios, boletas) siempre deben ir por la cola, no por aquí,
      // para respetar el escudo anti-ban.
      await sock.sendMessage(jid, { text });
      res.json({ ok: true });
    } catch (err) {
      console.error('[index] fallo en POST /internal/send-message:', err.message);
      res.status(502).json({ error: 'send_failed' });
    }
  });

  app.use('/internal', internalRouter);

  const port = process.env.PORT || 3001;
  // Importante: este servicio NUNCA debe tener un dominio público asignado
  // en Railway. Solo debe ser alcanzable por la red privada del proyecto
  // (backend.railway.internal -> whatsapp-engine.railway.internal); Railway
  // ya aísla eso a nivel de proyecto, por eso no hay binding especial aquí.
  app.listen(port, () => {
    console.log(`[index] servidor interno escuchando en el puerto ${port}`);
  });
}

async function main() {
  const sock = await startBaileys();
  startInternalServer(sock);
  startOutboxWorker(pgPool, sock);
}

main().catch((err) => {
  console.error('[index] error fatal arrancando whatsapp-engine:', err);
  process.exit(1);
});
