import { Router } from "express";
import {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} from "../controllers/products.controller.js";
import { authenticate, isAdmin } from "../middlewares/auth.js";
import { upload } from "../middlewares/upload.middleware.js";

// Montado en /api/products (ver app.js)
const router = Router();

// Públicas: cualquier visitante puede ver el catálogo
router.get("/", getProducts);
router.get("/:id", getProductById);

// Solo admin. Multer + Cloudinary procesa el campo "image" antes de llegar al controller.
router.post("/", authenticate, isAdmin, upload.single("image"), createProduct);
router.put("/:id", authenticate, isAdmin, upload.single("image"), updateProduct);
router.delete("/:id", authenticate, isAdmin, deleteProduct);

export default router;
