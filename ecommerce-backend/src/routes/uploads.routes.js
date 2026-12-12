import { Router } from "express";
import { subirArchivo } from "../controllers/uploads.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { uploadArchivo } from "../middlewares/upload.middleware.js";

// Montado en /api/uploads (ver app.js)
const router = Router();

// Hay que estar logueado: así no cualquiera puede llenar nuestro Cloudinary de archivos.
// El archivo va en el campo "archivo" (multipart/form-data).
router.post("/archivo", authenticate, uploadArchivo.single("archivo"), subirArchivo);

export default router;
