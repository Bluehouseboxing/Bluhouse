'use strict';

/**
 * Persistencia de la sesión de Baileys (multi-file auth state) en Postgres,
 * cifrada, porque el filesystem de Railway es efímero (se borra en cada
 * redeploy) y no podemos perder la vinculación de WhatsApp.
 *
 * Nota de criptografía: el backend Python (backend/app/core/crypto.py) cifra
 * otros campos con `cryptography.Fernet`, derivando la key con
 * SHA-256(SECRET_KEY) + base64 urlsafe. Fernet es un formato propio de esa
 * librería de Python y replicarlo byte a byte en Node no aporta nada: esta
 * columna (`whatsapp_sessions.encrypted_auth_state`) la escribe y la lee
 * EXCLUSIVAMENTE este servicio Node, Python nunca la toca. Por eso aquí
 * usamos nuestro propio esquema simple: AES-256-GCM con la key derivada de
 * SECRET_KEY vía SHA-256 (misma idea de derivación que Python, formato de
 * cifrado distinto porque cada stack solo necesita entenderse a sí mismo).
 */

const crypto = require('crypto');
const { initAuthCreds, BufferJSON } = require('@whiskeysockets/baileys');

function deriveKey() {
  const secret = process.env.SECRET_KEY || '';
  return crypto.createHash('sha256').update(secret).digest(); // 32 bytes -> AES-256
}

// Formato de almacenamiento: IV (12 bytes) || authTag (16 bytes) || ciphertext
function encryptJson(plainObject) {
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const serialized = JSON.stringify(plainObject, BufferJSON.replacer);
  const ciphertext = Buffer.concat([cipher.update(serialized, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, ciphertext]);
}

function decryptBuffer(buf) {
  const key = deriveKey();
  const iv = buf.subarray(0, 12);
  const authTag = buf.subarray(12, 28);
  const ciphertext = buf.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plaintext.toString('utf8'), BufferJSON.reviver);
}

/**
 * Lee y descifra el auth state guardado para un tenant. Devuelve null si no
 * hay nada todavía (fila ausente o columna vacía) para que Baileys arranque
 * de cero y genere un QR nuevo.
 */
async function loadAuthState(pgPool, tenantId) {
  const { rows } = await pgPool.query(
    `SELECT encrypted_auth_state
       FROM whatsapp_sessions
      WHERE tenant_id = $1 AND label = 'primary'
      LIMIT 1`,
    [tenantId]
  );
  if (!rows.length || !rows[0].encrypted_auth_state) {
    return null;
  }
  try {
    return decryptBuffer(rows[0].encrypted_auth_state);
  } catch (err) {
    // Clave rotada o fila corrupta: tratamos como "no hay sesión" en vez de
    // tumbar el proceso, Baileys simplemente pedirá un QR nuevo.
    console.error('[session] no se pudo descifrar encrypted_auth_state, se pedirá QR nuevo:', err.message);
    return null;
  }
}

/**
 * Cifra el auth state completo (creds + keys) y hace UPSERT en
 * whatsapp_sessions, label='primary'.
 */
async function saveAuthState(pgPool, tenantId, authStateJson) {
  const encrypted = encryptJson(authStateJson);
  await pgPool.query(
    `INSERT INTO whatsapp_sessions (tenant_id, label, encrypted_auth_state, updated_at)
     VALUES ($1, 'primary', $2, NOW())
     ON CONFLICT (tenant_id, label)
     DO UPDATE SET encrypted_auth_state = EXCLUDED.encrypted_auth_state,
                   updated_at = NOW()`,
    [tenantId, encrypted]
  );
}

/**
 * Construye un auth state compatible con la interfaz que Baileys espera
 * (`{ state: { creds, keys: { get, set } }, saveCreds }`), respaldado por
 * loadAuthState/saveAuthState en vez del multi-file state por defecto de
 * Baileys (que escribe en disco).
 */
async function useExternalAuthState(pgPool, tenantId) {
  const stored = await loadAuthState(pgPool, tenantId);
  const creds = (stored && stored.creds) || initAuthCreds();
  // keysData vive en memoria mientras el proceso corre; cada set() la
  // persiste completa de nuevo (el volumen de señales de Signal es chico).
  const keysData = (stored && stored.keys) || {};

  const persist = () => saveAuthState(pgPool, tenantId, { creds, keys: keysData });

  const keys = {
    get: async (type, ids) => {
      const result = {};
      const bucket = keysData[type] || {};
      for (const id of ids) {
        if (bucket[id] !== undefined) {
          result[id] = bucket[id];
        }
      }
      return result;
    },
    set: async (data) => {
      for (const type of Object.keys(data)) {
        keysData[type] = keysData[type] || {};
        for (const id of Object.keys(data[type])) {
          const value = data[type][id];
          if (value) {
            keysData[type][id] = value;
          } else {
            delete keysData[type][id];
          }
        }
      }
      await persist();
    }
  };

  const saveCreds = async () => {
    await persist();
  };

  return { state: { creds, keys }, saveCreds };
}

module.exports = {
  loadAuthState,
  saveAuthState,
  useExternalAuthState
};
