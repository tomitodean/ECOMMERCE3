import express from "express";
import cors from "cors";
import multer from "multer";

import userRoutes from "./routes/users.routes.js";
import productRoutes from "./routes/products.routes.js";
import orderRoutes from "./routes/orders.routes.js";
import categoryRoutes from "./routes/categories.routes.js";
import paymentRoutes from "./routes/payments.routes.js";
import uploadRoutes from "./routes/uploads.routes.js";

// Inicializar la aplicación Express
const app = express();

// En Render el servidor está detrás de un proxy: esto hace que req.protocol diga "https"
app.set("trust proxy", 1);

// CORS: damos permiso a la página de React para pedirle datos a este servidor.
// - En tu compu: cualquier puerto de localhost (Vite a veces arranca en 5174, 5175...).
//   Antes solo aceptaba el 5173, y si Vite usaba otro puerto el navegador bloqueaba
//   todo y la tienda decía "No se pudo conectar con el servidor".
// - En Render: la dirección de la variable FRONTEND_URL.
// Ojo: FRONTEND_URL va sin rutas ni "/" al final.
const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, "");
const esLocalhost = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
    cors({
        origin: (origin, callback) => {
            // Sin origin = Postman, el navegador abriendo la URL directo o el webhook de MercadoPago
            if (!origin || esLocalhost(origin) || origin === frontendUrl) {
                return callback(null, true);
            }
            console.warn(`CORS: se bloqueó un pedido desde ${origin}`);
            return callback(null, false);
        },
    })
);

// Parsea el cuerpo de las peticiones JSON (las de multipart/form-data las procesa Multer)
app.use(express.json());

// Prefijo de todas las rutas de la API
const API_PREFIX = "/api";

// Lista de recursos de la API (se usa abajo para montar los routers y en la ruta de inicio)
const recursos = [
    { path: "/users", router: userRoutes },
    { path: "/products", router: productRoutes },
    { path: "/orders", router: orderRoutes },
    { path: "/categories", router: categoryRoutes },
    { path: "/payments", router: paymentRoutes },
    { path: "/uploads", router: uploadRoutes }, // archivos que mandan los clientes
];

// Ruta de inicio: si abrís http://localhost:3000 responde que el servidor anda
// y muestra el array de rutas con la URL base del servidor incluida
// (en Render se arma sola con la URL pública).
app.get("/", (req, res) => {
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.send({
        success: true,
        message: "API de LD Gráfica funcionando",
        rutas: recursos.map((recurso) => `${baseUrl}${API_PREFIX}${recurso.path}`),
    });
});

// Chrome pide este archivo cuando abrís las herramientas de desarrollador (F12).
// Respondemos "sin contenido" para que no aparezca el error en la consola.
app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => {
    res.status(204).end();
});

// Cada router con su prefijo: /api/users, /api/products, etc.
recursos.forEach(({ path, router }) => app.use(`${API_PREFIX}${path}`, router));

// Ruta no encontrada
app.use((req, res) => {
    res.status(404).send({ success: false, message: `No existe la ruta ${req.method} ${req.originalUrl}` });
});

// Manejo de errores (ej: imagen muy pesada o formato no permitido al subir a Cloudinary)
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    console.error(error);

    if (error instanceof multer.MulterError) {
        // El límite depende de qué se sube: fotos de productos (5 MB) o archivos de clientes (20 MB)
        const esArchivoCliente = req.baseUrl.includes("uploads");
        const message =
            error.code === "LIMIT_FILE_SIZE"
                ? esArchivoCliente
                    ? "El archivo no puede pesar más de 20 MB"
                    : "La imagen no puede pesar más de 5 MB"
                : error.field || error.message;
        return res.status(400).send({ success: false, message });
    }

    return res.status(error.http_code || 500).send({
        success: false,
        message: error.message || "Error interno del servidor",
    });
});

export default app;
