import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

// Multer ya no guarda el archivo en disco: lo sube directo a Cloudinary.
// La URL pública queda en req.file.path y es la que guardamos en la base.
const storage = new CloudinaryStorage({
    cloudinary,
    params: (req) => ({
        // req.baseUrl es el prefijo del router (/api/users o /api/products)
        folder: req.baseUrl.includes("users") ? "ecommerce/users" : "ecommerce/products",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 800, crop: "limit" }],
    }),
});

export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB máximo
});

export default upload;

// ===========================================================
// ARCHIVOS DE LOS CLIENTES (el diseño que mandan con su pedido)
// ===========================================================
// Distinto de las fotos de productos:
//   - Aceptan PDF además de imágenes (los diseños suelen venir en PDF).
//   - NO se achican ni se convierten: el archivo tiene que llegar igual que lo mandó
//     el cliente, porque es lo que vamos a imprimir.
//   - Pueden pesar hasta 20 MB.
//   - Se guardan en otra carpeta de Cloudinary (ecommerce/archivos-clientes).
const TIPOS_ARCHIVO_CLIENTE = ["image/jpeg", "image/png", "application/pdf"];

const storageArchivos = new CloudinaryStorage({
    cloudinary,
    params: (req, file) => ({
        folder: "ecommerce/archivos-clientes",
        // Los PDF van como "raw" (archivo tal cual). Las imágenes, como "image".
        resource_type: file.mimetype === "application/pdf" ? "raw" : "image",
        // Conservo el nombre original (sin la extensión y sin caracteres raros) para reconocerlo
        public_id: `${Date.now()}-${file.originalname
            .replace(/\.[^.]+$/, "")
            .normalize("NFD")
            .replace(/[^\w-]+/g, "_")
            .slice(0, 60)}${file.mimetype === "application/pdf" ? ".pdf" : ""}`,
    }),
});

export const uploadArchivo = multer({
    storage: storageArchivos,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB máximo
    fileFilter: (req, file, cb) => {
        if (TIPOS_ARCHIVO_CLIENTE.includes(file.mimetype)) return cb(null, true);
        cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "El archivo tiene que ser JPG, PNG o PDF"));
    },
});
