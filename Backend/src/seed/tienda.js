const PERMISOS_TIENDA = [
  { codigo: "tienda.perfil", nombre: "Ver perfil de cliente", modulo: "Tienda" },
  { codigo: "tienda.pedidos", nombre: "Ver y gestionar pedidos", modulo: "Tienda" },
];

const EMPRESA_CLIENTES_WEB = {
  nombre: "Clientes Web",
  nit: "0",
};

async function seedPermisosTienda(pool) {
  for (const p of PERMISOS_TIENDA) {
    await pool.query(
      `INSERT INTO usuarios.permisos (codigo, nombre, descripcion, modulo)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, modulo = EXCLUDED.modulo`,
      [p.codigo, p.nombre, null, p.modulo]
    );
  }

  let rol = await pool.query("SELECT id FROM usuarios.roles WHERE nombre = $1", ["Cliente Tienda"]);
  if (rol.rows.length === 0) {
    const r = await pool.query(
      "INSERT INTO usuarios.roles (nombre, descripcion) VALUES ($1, $2) RETURNING id",
      ["Cliente Tienda", "Cliente registrado de la tienda web"]
    );
    rol = r.rows[0].id;
  } else {
    rol = rol.rows[0].id;
  }

  // Rol de cliente (usuarios.roles.externo, migración 35 de maxan-db): sin acceso al ERP.
  await pool.query("UPDATE usuarios.roles SET externo = true WHERE id = $1 AND externo = false", [rol]);

  for (const p of PERMISOS_TIENDA) {
    const perm = await pool.query("SELECT id FROM usuarios.permisos WHERE codigo = $1", [p.codigo]);
    if (perm.rows.length > 0) {
      await pool.query(
        "INSERT INTO usuarios.roles_permisos (rol_id, permiso_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [rol, perm.rows[0].id]
      );
    }
  }
}

async function ensureEmpresaClientesWeb(pool) {
  const result = await pool.query("SELECT id FROM usuarios.empresas WHERE nit = $1", [EMPRESA_CLIENTES_WEB.nit]);
  if (result.rows.length > 0) {
    return result.rows[0].id;
  }
  const created = await pool.query(
    "INSERT INTO usuarios.empresas (nombre, nit) VALUES ($1, $2) RETURNING id",
    [EMPRESA_CLIENTES_WEB.nombre, EMPRESA_CLIENTES_WEB.nit]
  );
  return created.rows[0].id;
}

module.exports = { seedPermisosTienda, ensureEmpresaClientesWeb, PERMISOS_TIENDA, EMPRESA_CLIENTES_WEB };
