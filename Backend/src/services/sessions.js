const crypto = require("crypto");
const { COOKIE_NAME, COOKIE_DOMAIN } = require("../config/auth");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// tercero_id: empresa cliente del usuario (portal de soporte; null si no tiene).
// interno: true si tiene algún rol del equipo Maxan; el ERP rechaza tokens con interno = false.
function buildTokenPayload(user, { roles, permisos, interno }) {
  return {
    id: user.id,
    empresa_id: user.empresa_id,
    username: user.username,
    nombres: user.nombres,
    apellidos: user.apellidos,
    tercero_id: user.tercero_id ?? null,
    roles,
    permisos,
    interno,
  };
}

async function createSession(pool, usuarioId, token, expiresAt) {
  await pool.query(
    "INSERT INTO usuarios.sesiones (usuario_id, token_hash, expires_at) VALUES ($1, $2, $3)",
    [usuarioId, hashToken(token), expiresAt]
  );
}

async function findSession(pool, token) {
  const result = await pool.query(
    `SELECT s.usuario_id
     FROM usuarios.sesiones s
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)]
  );
  return result.rows[0] || null;
}

async function revokeSession(pool, token) {
  await pool.query("DELETE FROM usuarios.sesiones WHERE token_hash = $1", [hashToken(token)]);
}

async function deleteUserSessions(pool, usuarioId) {
  await pool.query("DELETE FROM usuarios.sesiones WHERE usuario_id = $1", [usuarioId]);
}

function cookieOptions(expiresAt) {
  const isDev = process.env.NODE_ENV !== "production";
  const options = {
    httpOnly: true,
    secure: !isDev,
    sameSite: isDev ? "lax" : "none",
    path: "/",
  };
  if (expiresAt) {
    options.expires = expiresAt;
  }
  if (COOKIE_DOMAIN && COOKIE_DOMAIN !== "localhost") {
    options.domain = COOKIE_DOMAIN;
  }
  return options;
}

function setSessionCookie(res, token, expiresAt) {
  res.cookie(COOKIE_NAME, token, cookieOptions(expiresAt));
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions(new Date(Date.now() + 1000)));
}

module.exports = {
  hashToken,
  buildTokenPayload,
  createSession,
  findSession,
  revokeSession,
  deleteUserSessions,
  setSessionCookie,
  clearSessionCookie,
};
