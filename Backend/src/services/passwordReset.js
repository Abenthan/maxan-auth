const crypto = require("crypto");
const { hashToken } = require("./sessions");
const { PUBLIC_URL } = require("../config/mail");

const RESET_TTL_MINUTES = 30;
const RESET_COOLDOWN_SECONDS = 60;
const RESET_WINDOW_MINUTES = 15;
const RESET_MAX_PER_WINDOW = 3;

function createRawToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function expiryDate() {
  return new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);
}

async function cleanupExpiredPasswordResetTokens(pool) {
  await pool.query(
    `DELETE FROM usuarios.password_reset_tokens
     WHERE (used_at IS NULL AND expires_at < now() - interval '1 day')
        OR (used_at IS NOT NULL AND used_at < now() - interval '7 days')`
  );
}

async function canRequestPasswordReset(pool, usuarioId) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count, MAX(created_at) AS last_created_at
     FROM usuarios.password_reset_tokens
     WHERE usuario_id = $1 AND created_at > now() - ($2::int * interval '1 minute')`,
    [usuarioId, RESET_WINDOW_MINUTES]
  );
  const row = result.rows[0];
  const lastCreatedAt = row.last_created_at ? new Date(row.last_created_at).getTime() : 0;
  const elapsedSeconds = (Date.now() - lastCreatedAt) / 1000;
  return row.count < RESET_MAX_PER_WINDOW && elapsedSeconds >= RESET_COOLDOWN_SECONDS;
}

async function createPasswordResetToken(pool, usuarioId) {
  const token = createRawToken();
  const expiresAt = expiryDate();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      "UPDATE usuarios.password_reset_tokens SET used_at = now() WHERE usuario_id = $1 AND used_at IS NULL",
      [usuarioId]
    );
    await client.query(
      "INSERT INTO usuarios.password_reset_tokens (usuario_id, token_hash, expires_at) VALUES ($1, $2, $3)",
      [usuarioId, hashToken(token), expiresAt]
    );
    await client.query("COMMIT");
    return { token, expiresAt };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function consumePasswordResetToken(pool, rawToken, passwordHash) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT t.id, t.usuario_id
       FROM usuarios.password_reset_tokens t
       JOIN usuarios.usuarios u ON u.id = t.usuario_id
       JOIN usuarios.empresas e ON e.id = u.empresa_id
       WHERE t.token_hash = $1
         AND t.used_at IS NULL
         AND t.expires_at > now()
         AND u.activo = true
         AND e.activa = true
       FOR UPDATE OF t`,
      [hashToken(rawToken)]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const { id, usuario_id: usuarioId } = result.rows[0];
    await client.query("UPDATE usuarios.usuarios SET password_hash = $1 WHERE id = $2", [passwordHash, usuarioId]);
    await client.query("UPDATE usuarios.password_reset_tokens SET used_at = now() WHERE id = $1", [id]);
    await client.query(
      "UPDATE usuarios.password_reset_tokens SET used_at = now() WHERE usuario_id = $1 AND used_at IS NULL",
      [usuarioId]
    );
    await client.query("DELETE FROM usuarios.sesiones WHERE usuario_id = $1", [usuarioId]);
    await client.query("COMMIT");
    return usuarioId;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

function buildPasswordResetUrl(token, { app, redirect } = {}) {
  const url = new URL("/reset-password", PUBLIC_URL);
  if (app) url.searchParams.set("app", app);
  if (redirect) url.searchParams.set("redirect", redirect);
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}

module.exports = {
  RESET_TTL_MINUTES,
  cleanupExpiredPasswordResetTokens,
  canRequestPasswordReset,
  createPasswordResetToken,
  consumePasswordResetToken,
  buildPasswordResetUrl,
};
