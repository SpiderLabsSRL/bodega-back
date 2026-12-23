require("dotenv").config();
const express = require("express");
const cors = require("cors");
const compression = require("compression");
const { connectDB, query } = require("./db");
const { authenticate, authorize } = require("./src/middleware/auth");

const app = express();

// Rutas
//ejemplo :const authRoutes = require("./src/routes/authRoutes");
const authRoutes = require('./src/routes/authRoutes');
const ManagementSectionRoutes = require("./src/routes/ManagementSectionRoutes");
const productsRoutes = require('./src/routes/productsRoutes');
const formularioProductoRoutes = require("./src/routes/FormularioProductoRoutes");
const notesRoutes = require('./src/routes/notesRoutes');
const usersRoutes = require('./src/routes/usersRoutes');
const ventasRoutes = require('./src/routes/ventasRoutes');
const inventoryRoutes = require('./src/routes/inventoryRoutes');
const alertsRoutes = require("./src/routes/alertsRoutes");
const salesRoutes = require("./src/routes/salesRoutes");
const reportesRoutes = require("./src/routes/reportesRoutes");
const cotizacionesRoutes = require('./src/routes/cotizacionesRoutes');
const homeRoutes = require('./src/routes/HomeRoutes');
const cajaRoutes = require('./src/routes/cajaRoutes');
const cashRoutes = require("./src/routes/cashRoutes");
const pagosRoutes = require('./src/routes/pagosRoutes');
const ecommerceRoutes = require('./src/routes/ecommerceRoutes');
const clientesRoutes = require('./src/routes/ClientesRoutes');
const bodegaRoutes = require('./src/routes/BodegaRoutes');
const transferenciaRoutes = require("./src/routes/TransferenciaRoutes");

// Lista de orígenes permitidos (comparación EXACTA; antes se comparaba por
// substring y cualquier dominio que contuviera el texto era aceptado)
const allowedOrigins = new Set([
  "http://localhost:8080",
  "http://localhost:3000",
  "https://traxzioncochabamba.netlify.app",
  "https://traxzion.spiderlabsystems.com",
  "http://traxzion.spiderlabsystems.com",
  "https://bodega-back-wc9w.onrender.com",
  // Orígenes extra opcionales separados por coma (sin tocar código)
  ...(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
]);

// Opciones de configuración CORS
const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // permite herramientas como Postman
    // Origen no permitido: no se envían cabeceras CORS y el navegador bloquea
    return callback(null, allowedOrigins.has(origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"], // Asegura que PATCH está incluido
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400, // cachear el preflight 24h (menos peticiones OPTIONS)
};

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Cabeceras de seguridad básicas
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// Compresión gzip de las respuestas (los JSON con imágenes base64 son grandes)
app.use(compression());

// Aplica CORS
app.use(cors(corsOptions));

// Maneja solicitudes preflight (OPTIONS)
app.options("*", cors(corsOptions));

// Middleware para parsear JSON
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ============================================
// LIMITADOR DE INTENTOS DE LOGIN (fuerza bruta)
// ============================================
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

app.post("/api/auth/login", (req, res, next) => {
  const key = req.ip;
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (entry && now - entry.start < LOGIN_WINDOW_MS) {
    if (entry.count >= LOGIN_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Demasiados intentos de inicio de sesión. Intente nuevamente en unos minutos.",
      });
    }
    entry.count++;
  } else {
    loginAttempts.set(key, { start: now, count: 1 });
  }

  // Si el login fue exitoso se limpia el contador
  res.on("finish", () => {
    if (res.statusCode === 200) loginAttempts.delete(key);
  });
  next();
});

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of loginAttempts) {
    if (now - v.start >= LOGIN_WINDOW_MS) loginAttempts.delete(k);
  }
}, LOGIN_WINDOW_MS).unref();

// ============================================
// HEALTH CHECK PÚBLICO (UptimeRobot / monitoreo)
// No expone datos: solo confirma que el servidor y la BD responden.
// ============================================
const healthCheck = async (req, res) => {
  try {
    await query("SELECT 1");
    res.json({ status: "ok", db: "ok", time: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ status: "error", db: "down" });
  }
};

app.get("/api/health", healthCheck);

// Enlace que usa UptimeRobot: sin token responde solo el estado (200/503).
// Con token sigue la ruta normal y devuelve la lista de clientes.
app.get("/api/clientes/clientes", (req, res, next) => {
  if (req.headers.authorization) return next();
  return healthCheck(req, res);
});

// ============================================
// AUTENTICACIÓN GLOBAL
// Antes casi ninguna ruta exigía token: cualquiera podía crear usuarios,
// borrar productos o leer la caja. Ahora todas las rutas /api requieren
// token salvo las públicas listadas aquí.
// ============================================
const publicRoutes = [
  { method: "POST", path: /^\/auth\/login\/?$/ },
  { method: "POST", path: /^\/auth\/logout\/?$/ },
  { method: "GET", path: /^\/home\// }, // tienda pública
  { method: "GET", path: /^\/productos\/\d+\/imagen\/?$/ }, // imágenes usadas en <img src>
];

app.use("/api", (req, res, next) => {
  if (req.method === "OPTIONS") return next();
  const isPublic = publicRoutes.some(
    (r) =>
      (r.method === req.method || (r.method === "GET" && req.method === "HEAD")) &&
      r.path.test(req.path)
  );
  if (isPublic) return next();
  return authenticate(req, res, next);
});

// Gestión de usuarios: solo administradores
app.use("/api/users", authorize(["Admin"]));

// Rutas
//ejempl: app.use("/api/auth", authRoutes);
app.use('/api', authRoutes);
app.use("/api", ManagementSectionRoutes);
app.use('/api', productsRoutes);
app.use("/api", formularioProductoRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api', ventasRoutes);
app.use('/api', inventoryRoutes);
app.use("/api", alertsRoutes);
app.use("/api", salesRoutes);
app.use("/api", reportesRoutes);
app.use('/api', cotizacionesRoutes);
app.use('/api', homeRoutes);
app.use("/api", cajaRoutes);
app.use("/api", cashRoutes);
app.use('/api', pagosRoutes);
app.use('/api', ecommerceRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/bodegas', bodegaRoutes);
app.use("/api", transferenciaRoutes);

// Ruta de API inexistente
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});

// Manejador de errores global
app.use((err, req, res, next) => {
  console.error(err.stack);

  // Errores del cliente (JSON inválido, archivo no permitido / muy grande)
  if (
    err.type === "entity.parse.failed" ||
    err.type === "entity.too.large" ||
    err.name === "MulterError" ||
    /Solo se permiten/.test(err.message || "")
  ) {
    return res.status(400).json({ success: false, message: err.message });
  }

  res.status(500).json({
    success: false,
    message: "Error interno del servidor",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Iniciar el servidor
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET no está configurado en las variables de entorno");
    }
    await connectDB();
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error);
    process.exit(1);
  }
};

startServer();
