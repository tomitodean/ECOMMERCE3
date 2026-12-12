import { Router } from "express";
import { verifyOrder, webhook } from "../controllers/payments.controller.js";
import { authenticate } from "../middlewares/auth.js";

// Montado en /api/payments (ver app.js)
// La orden de pago se crea junto con el pedido, en POST /api/orders.
const router = Router();

// La página de resultado confirma el pago al volver de MercadoPago (sirve en localhost):
// consulta la orden en MercadoPago y actualiza el pedido
router.get("/verify-order/:orderId", authenticate, verifyOrder);

// Sin authenticate: quien llama es el servidor de MercadoPago, no nuestro frontend
router.post("/webhook", webhook);

export default router;
