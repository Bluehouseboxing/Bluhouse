'use strict';

/**
 * Cola de salida respaldada en Postgres (whatsapp_job_queue), no en memoria:
 * un restart del contenedor (frecuente en el plan compartido de Railway)
 * nunca debe perder un recordatorio, una boleta o una cotización pendiente.
 *
 * Escudo anti-ban: nunca se envía en ráfaga. Antes de cada mensaje se simula
 * "escribiendo..." y entre mensajes consecutivos se espera un delay aleatorio
 * largo (15-35s). Eso solo aplica cuando SÍ hubo un envío; si la cola estaba
 * vacía, el próximo chequeo es rápido (5s) porque ahí no hay riesgo de ban.
 */

const MAX_ATTEMPTS = 5;

function randomDelayMs(minSeconds, maxSeconds) {
  const seconds = minSeconds + Math.random() * (maxSeconds - minSeconds);
  return Math.round(seconds * 1000);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Toma el próximo job PENDING cuyo scheduled_for ya llegó, usando
 * SELECT ... FOR UPDATE SKIP LOCKED para que, si llega a correr más de una
 * instancia de este worker, no se pisen el mismo job. Lo marca PROCESSING
 * dentro de la misma transacción y hace commit antes de intentar el envío
 * real (que puede tardar varios segundos por el escudo anti-ban).
 */
async function claimNextJob(pgPool) {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT * FROM whatsapp_job_queue
        WHERE status = 'PENDING' AND scheduled_for <= NOW()
        ORDER BY scheduled_for
        LIMIT 1
        FOR UPDATE SKIP LOCKED`
    );

    if (!rows.length) {
      await client.query('COMMIT');
      return null;
    }

    const job = rows[0];
    await client.query(
      `UPDATE whatsapp_job_queue SET status = 'PROCESSING' WHERE id = $1`,
      [job.id]
    );
    await client.query('COMMIT');
    return job;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function markSent(pgPool, jobId) {
  await pgPool.query(
    `UPDATE whatsapp_job_queue SET status = 'SENT', sent_at = NOW() WHERE id = $1`,
    [jobId]
  );
}

async function markFailed(pgPool, job, errorMessage) {
  const attempts = (job.attempts || 0) + 1;
  const isFinal = attempts >= MAX_ATTEMPTS;
  await pgPool.query(
    `UPDATE whatsapp_job_queue
        SET status = $1, attempts = $2, last_error = $3
      WHERE id = $4`,
    [isFinal ? 'FAILED' : 'PENDING', attempts, String(errorMessage).slice(0, 2000), job.id]
  );
}

/**
 * El backend guarda el destinatario como E.164 (`to_phone_e164`, p. ej. "+573058166733").
 * Baileys necesita el JID: solo dígitos + "@s.whatsapp.net". (Antes el engine leía una columna
 * `recipient_jid` que no existe, así que todo envío fallaba.)
 */
function toJid(phoneE164) {
  const digits = String(phoneE164 || '').replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new Error(`teléfono inválido en el job: ${phoneE164}`);
  }
  return `${digits}@s.whatsapp.net`;
}

async function sendJob(sock, job) {
  const jid = toJid(job.to_phone_e164);

  // Escudo anti-ban: "escribiendo..." por 2-4s antes de cada envío.
  await sock.sendPresenceUpdate('composing', jid);
  await sleep(randomDelayMs(2, 4));

  if (job.job_type === 'WHATSAPP_TEXT') {
    await sock.sendMessage(jid, { text: job.text_body || '' });
    return;
  }

  if (job.job_type === 'WHATSAPP_MEDIA') {
    // TODO: media_file_key hoy se asume una URL pública directamente
    // consumible por Baileys (sock.sendMessage soporta { url } en `image`).
    // Si en el futuro media_file_key es una key de un bucket privado (S3 /
    // Railway volume), resolver aquí a una URL firmada o a un Buffer antes
    // de llamar a sendMessage.
    await sock.sendMessage(jid, {
      image: { url: job.media_file_key },
      caption: job.text_body || undefined
    });
    return;
  }

  throw new Error(`job_type desconocido: ${job.job_type}`);
}

/**
 * Procesa un único job (si hay alguno listo). Devuelve true si se intentó
 * un envío (sin importar si tuvo éxito o falló) para que el caller sepa que
 * debe aplicar el delay largo anti-ban antes del siguiente ciclo; devuelve
 * false si no había nada que hacer.
 */
async function processNextJob(pgPool, sock) {
  const job = await claimNextJob(pgPool);
  if (!job) {
    return false;
  }

  try {
    await sendJob(sock, job);
    await markSent(pgPool, job.id);
  } catch (err) {
    console.error(`[outbox] fallo enviando job ${job.id}:`, err.message);
    await markFailed(pgPool, job, err.message);
  }

  return true;
}

/**
 * Loop del worker. No usa setInterval de intervalo fijo porque el delay
 * entre envíos debe ser aleatorio (anti-ban); en vez de eso, se reprograma a
 * sí mismo con setTimeout tras cada ciclo.
 */
function startOutboxWorker(pgPool, sock) {
  let stopped = false;

  async function tick() {
    if (stopped) return;

    let didSend = false;
    try {
      didSend = await processNextJob(pgPool, sock);
    } catch (err) {
      console.error('[outbox] error inesperado procesando la cola:', err.message);
    }

    const nextDelay = didSend ? randomDelayMs(15, 35) : 5000;
    setTimeout(tick, nextDelay);
  }

  tick();

  return () => {
    stopped = true;
  };
}

module.exports = {
  processNextJob,
  startOutboxWorker,
  sendJob,
  toJid
};
