const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN, COOKIE_NAME } = require("../config/auth");
const { seedPermisos } = require("../seed/permisos");
const { seedPermisosTienda, ensureEmpresaClientesWeb } = require("../seed/tienda");
const { passwordError, passwordsMatch } = require("../lib/password");
const { safeRedirect, safeApp } = require("../lib/authContext");
const { sendPasswordResetEmail } = require("../services/mail");
const {
  cleanupExpiredPasswordResetTokens,
  canRequestPasswordReset,
  createPasswordResetToken,
  consumePasswordResetToken,
  buildPasswordResetUrl,
} = require("../services/passwordReset");
const {
  buildTokenPayload,
  createSession,
  findSession,
  revokeSession,
  deleteUserSessions,
  setSessionCookie,
  clearSessionCookie,
} = require("../services/sessions");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORGOT_PASSWORD_MESSAGE =
  "Si existe una cuenta con ese correo, recibirás un enlace para restablecer tu contraseña.";

function getPool(req) {
  return req.app.locals.pool;
}

// interno = tiene al menos un rol del equipo Maxan (usuarios.roles.externo = false).
// Los usuarios solo con roles de cliente (Cliente Tienda, Cliente Helpdesk) no entran al ERP.
async function cargarRolesPermisos(pool, usuarioId) {
  const rolesResult = await pool.query(
    `SELECT r.nombre, r.externo
     FROM usuarios.roles r
     JOIN usuarios.usuarios_roles ur ON ur.rol_id = r.id
     WHERE ur.usuario_id = $1`,
    [usuarioId]
  );
  const roles = rolesResult.rows.map((r) => r.nombre);
  const interno = rolesResult.rows.some((r) => !r.externo);

  const permisosResult = await pool.query(
    `SELECT DISTINCT p.codigo
     FROM usuarios.permisos p
     JOIN usuarios.roles_permisos rp ON rp.permiso_id = p.id
     JOIN usuarios.usuarios_roles ur ON ur.rol_id = rp.rol_id
     WHERE ur.usuario_id = $1`,
    [usuarioId]
  );
  const permisos = permisosResult.rows.map((p) => p.codigo);

  return { roles, permisos, interno };
}

function formatearUser(user, { roles, permisos, interno }) {
  return {
    id: user.id,
    empresa_id: user.empresa_id,
    empresa_nombre: user.empresa_nombre,
    username: user.username,
    email: user.email,
    nombres: user.nombres,
    apellidos: user.apellidos,
    tercero_id: user.tercero_id ?? null,
    roles,
    permisos,
    interno,
  };
}

async function login(req, res) {
  const pool = getPool(req);
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Usuario y contraseña requeridos" });
    }

    const userResult = await pool.query(
      `SELECT u.*, e.nombre AS empresa_nombre, e.nit AS empresa_nit
       FROM usuarios.usuarios u
       JOIN usuarios.empresas e ON e.id = u.empresa_id
       WHERE (u.username = $1 OR u.email = $1) AND u.activo = true AND e.activa = true`,
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const acceso = await cargarRolesPermisos(pool, user.id);
    const token = jwt.sign(buildTokenPayload(user, acceso), JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const expiresAt = new Date(jwt.decode(token).exp * 1000);

    await createSession(pool, user.id, token, expiresAt);
    setSessionCookie(res, token, expiresAt);

    res.json({ token, user: formatearUser(user, acceso) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function register(req, res) {
  const pool = getPool(req);
  try {
    const { nombres, apellidos, email, password, password_confirm, acepta_datos } = req.body;
    if (!nombres || !apellidos || !email || !password || !password_confirm) {
      return res.status(400).json({ error: "Todos los campos son requeridos" });
    }
    if (acepta_datos !== true) {
      return res.status(400).json({ error: "Debes aceptar el tratamiento de tus datos personales" });
    }

    const passwordValidation = passwordError(password);
    if (passwordValidation) {
      return res.status(400).json({ error: passwordValidation });
    }
    if (!passwordsMatch(password, password_confirm)) {
      return res.status(400).json({ error: "Las contraseñas no coinciden" });
    }

    const username = email.trim().toLowerCase();
    const emailNormalizado = username;
    if (!EMAIL_RE.test(emailNormalizado)) {
      return res.status(400).json({ error: "Ingresa un correo electrónico válido" });
    }

    const existe = await pool.query(
      "SELECT id FROM usuarios.usuarios WHERE username = $1 OR email = $2",
      [username, emailNormalizado]
    );
    if (existe.rows.length > 0) {
      return res.status(409).json({ error: "El email ya está registrado" });
    }

    await pool.query("BEGIN");

    const empresaId = await ensureEmpresaClientesWeb(pool);
    const password_hash = await bcrypt.hash(password, 10);
    const usuarioResult = await pool.query(
      `INSERT INTO usuarios.usuarios (empresa_id, username, email, password_hash, nombres, apellidos)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [empresaId, username, emailNormalizado, password_hash, nombres.trim(), apellidos.trim()]
    );
    const usuarioId = usuarioResult.rows[0].id;

    await seedPermisosTienda(pool);

    const rolResult = await pool.query("SELECT id FROM usuarios.roles WHERE nombre = $1", ["Cliente Tienda"]);
    if (rolResult.rows.length > 0) {
      await pool.query(
        "INSERT INTO usuarios.usuarios_roles (usuario_id, rol_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [usuarioId, rolResult.rows[0].id]
      );
    }

    await pool.query("COMMIT");
    res.status(201).json({ success: true, message: "Registro exitoso. Ya puedes iniciar sesión." });
  } catch (error) {
    await pool.query("ROLLBACK").catch(() => {});
    if (error.code === "23505") {
      return res.status(409).json({ error: "El email ya está registrado" });
    }
    res.status(500).json({ error: error.message });
  }
}

async function session(req, res) {
  const pool = getPool(req);
  try {
    const token = req.cookies[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "No hay sesión activa" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      clearSessionCookie(res);
      return res.status(401).json({ error: "Sesión no válida o expirada" });
    }

    const sesion = await findSession(pool, token);
    if (!sesion || sesion.usuario_id !== decoded.id) {
      clearSessionCookie(res);
      return res.status(401).json({ error: "Sesión no válida o expirada" });
    }

    const userResult = await pool.query(
      `SELECT u.id, u.empresa_id, e.nombre AS empresa_nombre, u.username, u.email, u.nombres, u.apellidos, u.activo, u.tercero_id
       FROM usuarios.usuarios u
       JOIN usuarios.empresas e ON e.id = u.empresa_id
       WHERE u.id = $1 AND u.activo = true`,
      [decoded.id]
    );
    if (userResult.rows.length === 0) {
      clearSessionCookie(res);
      return res.status(401).json({ error: "Usuario no encontrado" });
    }

    const user = userResult.rows[0];
    const acceso = await cargarRolesPermisos(pool, user.id);
    const nuevoToken = jwt.sign(buildTokenPayload(user, acceso), JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const expiresAt = new Date(jwt.decode(nuevoToken).exp * 1000);

    await createSession(pool, user.id, nuevoToken, expiresAt);
    setSessionCookie(res, nuevoToken, expiresAt);

    res.json({ token: nuevoToken, user: formatearUser(user, acceso) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function logout(req, res) {
  const pool = getPool(req);
  try {
    const token = req.cookies[COOKIE_NAME];
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        await deleteUserSessions(pool, decoded.id);
      } catch {
        await revokeSession(pool, token);
      }
    }
    clearSessionCookie(res);
    res.json({ success: true, message: "Sesión cerrada" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function me(req, res) {
  const pool = getPool(req);
  try {
    const userResult = await pool.query(
      `SELECT u.id, u.empresa_id, e.nombre AS empresa_nombre, u.username, u.email, u.nombres, u.apellidos, u.activo
       FROM usuarios.usuarios u
       JOIN usuarios.empresas e ON e.id = u.empresa_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json({
      ...userResult.rows[0],
      tercero_id: req.user.tercero_id ?? null,
      roles: req.user.roles,
      permisos: req.user.permisos,
      interno: req.user.interno,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function changePassword(req, res) {
  const pool = getPool(req);
  try {
    const { password_actual, password_nueva, password_nueva_confirmacion } = req.body;
    if (!password_actual || !password_nueva || !password_nueva_confirmacion) {
      return res.status(400).json({ error: "Contraseña actual, nueva y confirmación son requeridas" });
    }

    const passwordValidation = passwordError(password_nueva);
    if (passwordValidation) {
      return res.status(400).json({ error: passwordValidation });
    }
    if (!passwordsMatch(password_nueva, password_nueva_confirmacion)) {
      return res.status(400).json({ error: "Las contraseñas nuevas no coinciden" });
    }

    const userResult = await pool.query("SELECT password_hash FROM usuarios.usuarios WHERE id = $1", [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const valid = await bcrypt.compare(password_actual, userResult.rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: "La contraseña actual no es correcta" });
    }

    const password_hash = await bcrypt.hash(password_nueva, 10);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("UPDATE usuarios.usuarios SET password_hash = $1 WHERE id = $2", [password_hash, req.user.id]);
      await client.query("DELETE FROM usuarios.sesiones WHERE usuario_id = $1", [req.user.id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    clearSessionCookie(res);
    res.json({
      success: true,
      message: "Contraseña actualizada. Inicia sesión nuevamente.",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function forgotPassword(req, res) {
  const pool = getPool(req);
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: "Correo electrónico requerido" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Ingresa un correo electrónico válido" });
    }

    await cleanupExpiredPasswordResetTokens(pool).catch((error) => {
      console.error("No se pudieron limpiar tokens de recuperación expirados:", error.message);
    });

    const userResult = await pool.query(
      `SELECT u.id, u.email, u.nombres
       FROM usuarios.usuarios u
       JOIN usuarios.empresas e ON e.id = u.empresa_id
       WHERE lower(u.email) = $1 AND u.activo = true AND e.activa = true`,
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
    }

    const user = userResult.rows[0];
    const puedeSolicitar = await canRequestPasswordReset(pool, user.id);
    if (!puedeSolicitar) {
      return res.json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
    }

    const { token } = await createPasswordResetToken(pool, user.id);
    const resetUrl = buildPasswordResetUrl(token, {
      app: safeApp(req.body.app),
      redirect: safeRedirect(req.body.redirect),
    });

    try {
      await sendPasswordResetEmail({
        to: user.email,
        nombre: user.nombres,
        resetUrl,
      });
    } catch (error) {
      console.error("No se pudo enviar el correo de recuperación:", error.message);
    }

    res.json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
  } catch (error) {
    console.error("Error en forgot-password:", error.message);
    res.status(500).json({ error: "No se pudo procesar la solicitud. Intenta de nuevo." });
  }
}

async function resetPassword(req, res) {
  const pool = getPool(req);
  try {
    const token = String(req.body.token || "").trim();
    const { password, password_confirm } = req.body;

    if (!token) {
      return res.status(400).json({ error: "El enlace de recuperación no es válido. Solicita uno nuevo." });
    }
    if (!password || !password_confirm) {
      return res.status(400).json({ error: "La nueva contraseña y su confirmación son requeridas" });
    }

    const passwordValidation = passwordError(password);
    if (passwordValidation) {
      return res.status(400).json({ error: passwordValidation });
    }
    if (!passwordsMatch(password, password_confirm)) {
      return res.status(400).json({ error: "Las contraseñas no coinciden" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const usuarioId = await consumePasswordResetToken(pool, token, password_hash);
    if (!usuarioId) {
      return res.status(400).json({
        error: "El enlace de recuperación es inválido o expiró. Solicita uno nuevo.",
      });
    }

    res.json({
      success: true,
      message: "Contraseña actualizada. Inicia sesión con tu nueva contraseña.",
    });
  } catch (error) {
    console.error("Error en reset-password:", error.message);
    res.status(500).json({ error: "No se pudo actualizar la contraseña. Intenta de nuevo." });
  }
}

async function checkFirstRun(req, res) {
  const pool = getPool(req);
  try {
    const result = await pool.query("SELECT COUNT(*)::int AS count FROM usuarios.usuarios");
    res.json({ firstRun: result.rows[0].count === 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function seedAdmin(req, res) {
  const pool = getPool(req);
  try {
    const existentes = await pool.query("SELECT COUNT(*)::int AS count FROM usuarios.usuarios");
    if (existentes.rows[0].count > 0) {
      return res.status(409).json({ error: "Ya existen usuarios en el sistema. Seed admin solo disponible en el primer arranque." });
    }

    const { empresa_nombre, empresa_nit, username, email, password, nombres, apellidos } = req.body;
    if (!empresa_nombre || !empresa_nit || !username || !email || !password || !nombres || !apellidos) {
      return res.status(400).json({ error: "Todos los campos son requeridos" });
    }

    await pool.query("BEGIN");

    const empresaResult = await pool.query(
      "INSERT INTO usuarios.empresas (nombre, nit) VALUES ($1, $2) RETURNING id",
      [empresa_nombre, empresa_nit]
    );
    const empresaId = empresaResult.rows[0].id;

    const password_hash = await bcrypt.hash(password, 10);
    const usuarioResult = await pool.query(
      `INSERT INTO usuarios.usuarios (empresa_id, username, email, password_hash, nombres, apellidos)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [empresaId, username, email, password_hash, nombres, apellidos]
    );
    const usuarioId = usuarioResult.rows[0].id;

    await seedPermisos(pool);

    const rolResult = await pool.query("SELECT id FROM usuarios.roles WHERE nombre = $1", ["Administrador"]);
    if (rolResult.rows.length > 0) {
      await pool.query(
        "INSERT INTO usuarios.usuarios_roles (usuario_id, rol_id) VALUES ($1, $2)",
        [usuarioId, rolResult.rows[0].id]
      );
    }

    await pool.query("COMMIT");
    res.status(201).json({ success: true, message: "Usuario administrador creado exitosamente" });
  } catch (error) {
    await pool.query("ROLLBACK").catch(() => {});
    if (error.code === "23505") {
      const campo = error.constraint?.includes("username") ? "nombre de usuario" : "email";
      return res.status(409).json({ error: `El ${campo} ya está registrado` });
    }
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  login,
  register,
  session,
  logout,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
  checkFirstRun,
  seedAdmin,
};
