const { query } = require("../../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const authenticateUser = async (usuario, contraseña) => {
  try {
    // Buscar usuario en la base de datos con información de bodega
    const userQuery = `
      SELECT 
        u.idusuario,
        u.nombres,
        u.apellidos,
        u.usuario,
        u.contraseña,
        u.rol,
        u.estado,
        u.idbodega,
        b.nombre as bodega_nombre
      FROM usuarios u
      LEFT JOIN bodegas b ON u.idbodega = b.idbodega
      WHERE u.usuario = $1 AND u.estado IN (0, 1)
    `;

    const result = await query(userQuery, [usuario]);

    if (result.rows.length === 0) {
      return {
        success: false,
        message: "Usuario o contraseña incorrectos"
      };
    }

    const user = result.rows[0];

    // Verificar contraseña
    const isPasswordValid = await bcrypt.compare(contraseña, user.contraseña);

    if (!isPasswordValid) {
      return {
        success: false,
        message: "Usuario o contraseña incorrectos"
      };
    }

    // Verificar estado del usuario
    if (user.estado !== 0) {
      return {
        success: false,
        message: "Usuario inactivo"
      };
    }

    // Generar token JWT incluyendo idbodega
    const token = jwt.sign(
      {
        id: user.idusuario,
        usuario: user.usuario,
        rol: user.rol,
        idbodega: user.idbodega  // Incluir bodega en el token
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    // Preparar datos del usuario para retornar (sin contraseña)
    const userData = {
      idUsuario: user.idusuario,
      nombres: user.nombres,
      apellidos: user.apellidos,
      usuario: user.usuario,
      rol: user.rol,
      estado: user.estado,
      idbodega: user.idbodega,
      bodegaNombre: user.bodega_nombre  // Incluir nombre de bodega (opcional)
    };

    return {
      success: true,
      message: "Autenticación exitosa",
      token,
      user: userData
    };

  } catch (error) {
    console.error("Error en authService:", error);
    throw new Error("Error al autenticar usuario");
  }
};

module.exports = {
  authenticateUser
};