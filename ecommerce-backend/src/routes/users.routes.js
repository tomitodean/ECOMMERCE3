import { Router } from "express";
import {
    createUser,
    loginUser,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    getFavoritos,
    agregarFavorito,
    quitarFavorito,
    sumarFavoritos,
} from "../controllers/users.controller.js";
import { authenticate, isAdmin } from "../middlewares/auth.js";
import { upload } from "../middlewares/upload.middleware.js";

// Montado en /api/users (ver app.js)
const router = Router();

// Favoritos del usuario logueado. Van ANTES de "/:id" para que "me" no se tome como un id.
router.get("/me/favoritos", authenticate, getFavoritos);                       // ver mis favoritos
router.put("/me/favoritos", authenticate, sumarFavoritos);                     // sumar los del navegador
router.post("/me/favoritos/:productId", authenticate, agregarFavorito);        // agregar uno
router.delete("/me/favoritos/:productId", authenticate, quitarFavorito);       // quitar uno

router.get("/", authenticate, isAdmin, getUsers);                 // todos los usuarios (admin)
router.get("/:id", authenticate, getUserById);                         // un usuario
router.post("/", upload.single("avatar"), createUser);               // registro (avatar opcional)
router.post("/login", loginUser);                                    // login → token
router.put("/:id", authenticate, upload.single("avatar"), updateUser); // actualizar (con imagen)
router.delete("/:id", authenticate, isAdmin, deleteUser);         // eliminar (admin)

export default router;
