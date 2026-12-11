// src/routes/TransferenciaRoutes.js
const express = require("express");
const router = express.Router();
const { authorize } = require("../middleware/auth");
// Solo un administrador puede aprobar, observar o rechazar transferencias
const soloAdmin = authorize(["Admin"]);
const transferenciaController = require("../controllers/TransferenciaController");

// Obtener todas las transferencias (filtradas por rol)
router.get("/transferencias", transferenciaController.getTransferencias);

// Rutas fijas ANTES de /transferencias/:idtransferencia (si no, "pendientes" se tomaba como ID)
// Obtener transferencias pendientes (solo Admin)
router.get("/transferencias/pendientes", transferenciaController.getTransferenciasPendientes);

// Obtener transferencias de un usuario específico
router.get("/transferencias/usuario/:idusuario", transferenciaController.getTransferenciasByUsuario);

// Contar transferencias pendientes
router.get("/transferencias/pendientes/count", transferenciaController.countTransferenciasPendientes);

// Obtener una transferencia por ID
router.get("/transferencias/:idtransferencia", transferenciaController.getTransferenciaById);

// Crear una nueva transferencia
router.post("/transferencias", transferenciaController.crearTransferencia);

// Aprobar una transferencia
router.put("/transferencias/:idtransferencia/aprobar", soloAdmin, transferenciaController.aprobarTransferencia);

// Observar una transferencia
router.put("/transferencias/:idtransferencia/observar", soloAdmin, transferenciaController.observarTransferencia);

// Rechazar una transferencia
router.put("/transferencias/:idtransferencia/rechazar", soloAdmin, transferenciaController.rechazarTransferencia);


module.exports = router;