import { Router } from "express";
import { createOrder, getOrders, updateOrderStatus, deleteOrder, getCostoEnvio } from "../controllers/orders.controller.js";
import { authenticate, isAdmin } from "../middlewares/auth.js";

// Montado en /api/orders (ver app.js)
const router = Router();

router.get("/costo-envio", getCostoEnvio);                                // costo del envío (público)
router.get("/", authenticate, getOrders);                             // admin: todas / cliente: las suyas
router.post("/", authenticate, createOrder);                          // crear pedido
router.put("/:id", authenticate, isAdmin, updateOrderStatus);    // cambiar estado (admin)
router.delete("/:id", authenticate, isAdmin, deleteOrder);       // borrar pedido (admin)

export default router;
