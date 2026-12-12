import { Router } from "express";
import {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from "../controllers/categories.controller.js";
import { authenticate, isAdmin } from "../middlewares/auth.js";

// Montado en /api/categories (ver app.js)
const router = Router();

router.get("/", getCategories);
router.post("/", authenticate, isAdmin, createCategory);
router.put("/:id", authenticate, isAdmin, updateCategory);
router.delete("/:id", authenticate, isAdmin, deleteCategory);

export default router;
