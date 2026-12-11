const usersService = require("../services/usersService");
const { clearUserCache } = require("../middleware/auth");

const getUsuarios = async (req, res) => {
  try {
    const usuarios = await usersService.getUsuarios();
    res.json(usuarios);
  } catch (error) {
    console.error("Error en getUsuarios:", error);
    res.status(500).json({ error: error.message });
  }
};

const createUsuario = async (req, res) => {
  try {
    const { nombres, apellidos, telefono, usuario, contraseña, rol, idbodega } = req.body;
    
    // Validaciones básicas
    if (!nombres || !apellidos || !telefono || !usuario || !rol) {
      return res.status(400).json({ error: "Todos los campos son obligatorios" });
    }

    if (!contraseña) {
      return res.status(400).json({ error: "La contraseña es obligatoria" });
    }

    if (telefono.length !== 8) {
      return res.status(400).json({ error: "El teléfono debe tener 8 dígitos" });
    }

    if (!idbodega) {
      return res.status(400).json({ error: "La bodega es obligatoria" });
    }

    const nuevoUsuario = await usersService.createUsuario({
      nombres,
      apellidos,
      telefono,
      usuario,
      contraseña,
      rol,
      idbodega,
    });

    res.status(201).json(nuevoUsuario);
  } catch (error) {
    console.error("Error en createUsuario:", error);
    res.status(500).json({ error: error.message });
  }
};

const updateUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombres, apellidos, telefono, usuario, contraseña, rol, idbodega } = req.body;

    if (!nombres || !apellidos || !telefono || !usuario || !rol) {
      return res.status(400).json({ error: "Todos los campos son obligatorios" });
    }

    if (telefono.length !== 8) {
      return res.status(400).json({ error: "El teléfono debe tener 8 dígitos" });
    }

    if (!idbodega) {
      return res.status(400).json({ error: "La bodega es obligatoria" });
    }

    const usuarioActualizado = await usersService.updateUsuario(parseInt(id), {
      nombres,
      apellidos,
      telefono,
      usuario,
      contraseña,
      rol,
      idbodega,
    });

    clearUserCache(id);
    res.json(usuarioActualizado);
  } catch (error) {
    console.error("Error en updateUsuario:", error);
    res.status(500).json({ error: error.message });
  }
};

const deleteUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user && Number(id) === Number(req.user.id)) {
      return res.status(400).json({ error: "No puede eliminar su propio usuario" });
    }
    await usersService.deleteUsuario(parseInt(id));
    clearUserCache(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error en deleteUsuario:", error);
    res.status(500).json({ error: error.message });
  }
};

const toggleUsuarioStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user && Number(id) === Number(req.user.id)) {
      return res.status(400).json({ error: "No puede desactivar su propio usuario" });
    }
    const usuario = await usersService.toggleUsuarioStatus(parseInt(id));
    clearUserCache(id);
    res.json(usuario);
  } catch (error) {
    console.error("Error en toggleUsuarioStatus:", error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getUsuarios,
  createUsuario,
  updateUsuario,
  deleteUsuario,
  toggleUsuarioStatus,
};