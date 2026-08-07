-- Migración 01: sesiones centralizadas (SSO maxan-auth)
-- Tabla compartida en el schema `usuarios` del ERP (no duplicar datos).
-- token_hash = sha256(JWT) para revocación/logout global sin almacenar el token en claro.

CREATE TABLE IF NOT EXISTS usuarios.sesiones (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios.usuarios(id) ON DELETE CASCADE,
  token_hash  VARCHAR(64) NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sesiones_token_hash ON usuarios.sesiones(token_hash);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario_id ON usuarios.sesiones(usuario_id);
