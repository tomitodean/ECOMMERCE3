// Carga en MongoDB las 8 categorías de la tienda y los 3 productos que antes estaban
// escritos a mano en el inicio (Home.jsx): DTF UV, DTF Textil y Corpóreos.
// Sube las fotos de los productos a Cloudinary.
// Uso (desde la carpeta ecommerce-backend):  npm run seed:productos
//
// Se puede correr más de una vez: si el producto ya existe (mismo nombre), lo actualiza
// en vez de duplicarlo. El stock solo se pone la primera vez (no pisa el que ya tengas).
import "dotenv/config";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { connectDB } from "./src/config/db.js";
import cloudinary from "./src/config/cloudinary.js";
import Product from "./src/models/Product.model.js";
import Category from "./src/models/Category.model.js";

// Las 8 categorías de la tienda (las mismas del menú "Productos" del frontend,
// ecommerce-frontend/src/data/categorias.js). Se guardan en la colección "categories".
const CATEGORIAS = [
    "DTF UV",
    "DTF Textil",
    "Corpóreos",
    "Cartelería",
    "Gigantografía",
    "Impresión Digital",
    "Banners",
    "Vinilos",
];

// Las fotos están en el frontend: ../ecommerce-frontend/src/assets/images/productos
const carpetaActual = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_FOTOS = path.join(carpetaActual, "..", "ecommerce-frontend", "src", "assets", "images", "productos");

// Stock inicial (solo para productos nuevos). Cambialo después desde el admin.
const STOCK_INICIAL = 100;

const productos = [
    {
        name: "DTF UV - Stickers Premium",
        description:
            "Excelente adherencia a cualquier superficie, resistente al agua y a la intemperie, con colores vibrantes y duraderos.",
        price: 14500,
        category: "dtf-uv",
        detallePrecio: "Cotización el metro cuadrado (28x100cm - Archivo PNG)",
        foto: "DTF UV.png",
    },
    {
        name: "DTF TEXTIL - Estampado",
        description: "Bolsas de Friselina con diseño personalizado en distintas medidas y colores.",
        price: 19000,
        category: "dtf-textil",
        detallePrecio: "Cotización el metro cuadrado (58x100cm - Archivo PNG)",
        foto: "DTF TEXTIL BOLSAS DE FRISELINA.png",
    },
    {
        name: "CORPÓREOS - 3D con Acrílico",
        description:
            "Carteles corpóreos con impresión 3D, con acrílico de alta calidad, ideales para destacar tu marca con elegancia y durabilidad.",
        price: 50000,
        category: "corporeos",
        detallePrecio: "Cotización según medida",
        foto: "CORPOREOS 3D ACRILICO.png",
    },
];

try {
    await connectDB();

    // 1. Categorías: las creo si no existen (si ya están, no hace nada)
    for (const name of CATEGORIAS) {
        await Category.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
    }
    console.log(`✔ Categorías: ${CATEGORIAS.join(", ")}`);

    // 2. Productos destacados

    for (const { foto, ...datos } of productos) {
        const rutaFoto = path.join(CARPETA_FOTOS, foto);
        if (!fs.existsSync(rutaFoto)) {
            console.warn(`No encontré la foto ${rutaFoto}: salteo "${datos.name}"`);
            continue;
        }

        // Subo la foto a la misma carpeta y con el mismo tamaño que las del admin.
        // public_id fijo + overwrite: si corrés el script de nuevo, no se duplica la foto.
        const subida = await cloudinary.uploader.upload(rutaFoto, {
            folder: "ecommerce/products",
            public_id: foto.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            overwrite: true,
            transformation: [{ width: 800, crop: "limit" }],
        });

        // Busco por nombre: si existe lo actualizo, si no lo creo
        const resultado = await Product.findOneAndUpdate(
            { name: datos.name },
            {
                $set: { ...datos, image: subida.secure_url, featured: true },
                $setOnInsert: { stock: STOCK_INICIAL },
            },
            { upsert: true, returnDocument: "after", runValidators: true }
        );

        console.log(`✔ ${resultado.name}  →  ${resultado._id}`);
    }

    console.log("\nListo: las categorías y los productos están en MongoDB (los productos, como destacados).");
} catch (error) {
    console.error("Error al cargar los productos:", error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
