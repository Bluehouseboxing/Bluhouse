'use strict';
// Contrato entre el modelo WhatsappJobQueue (FastAPI) y el worker: nombres de columna y JID.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sendJob, toJid } = require('../src/queue/outbox');

test('toJid convierte E.164 a JID de WhatsApp', () => {
  assert.equal(toJid('+573058166733'), '573058166733@s.whatsapp.net');
  assert.equal(toJid('573058166733'), '573058166733@s.whatsapp.net');
});

test('toJid rechaza teléfonos inválidos', () => {
  assert.throws(() => toJid(''), /inválido/);
  assert.throws(() => toJid('123'), /inválido/);
  assert.throws(() => toJid(null), /inválido/);
});

test('sendJob lee to_phone_e164 y text_body (columnas reales del backend)', async () => {
  const sent = [];
  const sock = {
    sendPresenceUpdate: async () => {},
    sendMessage: async (jid, content) => sent.push({ jid, content }),
  };
  // sin esperas anti-ban reales en la prueba
  const realSetTimeout = global.setTimeout;
  global.setTimeout = (fn) => realSetTimeout(fn, 0);
  try {
    await sendJob(sock, { job_type: 'WHATSAPP_TEXT', to_phone_e164: '+573001112233', text_body: 'Hola' });
  } finally {
    global.setTimeout = realSetTimeout;
  }
  assert.deepEqual(sent, [{ jid: '573001112233@s.whatsapp.net', content: { text: 'Hola' } }]);
});

test('sendJob con tipo desconocido lanza error', async () => {
  const sock = { sendPresenceUpdate: async () => {}, sendMessage: async () => {} };
  const realSetTimeout = global.setTimeout;
  global.setTimeout = (fn) => realSetTimeout(fn, 0);
  try {
    await assert.rejects(() => sendJob(sock, { job_type: 'OTRO', to_phone_e164: '+573001112233' }), /desconocido/);
  } finally {
    global.setTimeout = realSetTimeout;
  }
});
