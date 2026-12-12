import mongoose from "mongoose";
import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";

// ===========================================================
// PAGOS CON MERCADOPAGO CHECKOUT PRO — API DE ORDERS
// ===========================================================
// La orden de pago se CREA en orders.controller.js (createOrder), junto con el pedido.
// Acá queda todo lo que pasa DESPUÉS de pagar:
//   - verifyOrder: la página de resultado pregunta cómo quedó el pago
//   - webhook: MercadoPago avisa que el pago cambió (solo cuando el backend está online)
// En los dos casos le preguntamos a MercadoPago con GET /v1/orders/:id
// (no confiamos en lo que llega en la URL ni en el aviso).

const MP_API = "https://api.mercadopago.com";

// Consulta una orden en MercadoPago. Si no contesta en 10 segundos, cortamos.
async function consultarOrdenMP(mpOrderId) {
    const respuesta = await fetch(`${MP_API}/v1/orders/${encodeURIComponent(mpOrderId)}`, {
        headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
        signal: AbortSignal.timeout(10000),
    });

    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
        const error = new Error(datos?.message || `MercadoPago respondió ${respuesta.status}`);
        error.detalle = datos;
        throw error;
    }
    return datos;
}

// Traduce el estado de la orden de MP al estado de NUESTRO pedido.
// null = no cambiar nada (todavía no se pagó: created, action_required, processing...)
function estadoSegunOrder(status, statusDetail) {
    if (statusDetail === "refunded") return "cancelado"; // el pago fue devuelto
    if (status === "processed") return "pagado";
    if (["failed", "canceled", "cancelled", "expired", "refunded"].includes(status)) return "cancelado";
    return null;
}

// Cuando un pedido pasa a "pagado", descuento del stock lo que se compró.
// Uso $max con 0 para que el stock nunca quede negativo.
async function descontarStock(pedido) {
    for (const item of pedido.items) {
        await Product.updateOne({ _id: item.product }, [
            { $set: { stock: { $max: [0, { $subtract: ["$stock", item.quantity] }] } } },
        ]);
    }
}

// ===========================================================
// SINCRONIZAR: pasa lo que dice MercadoPago a NUESTRO pedido
// ===========================================================
// Recibe la orden tal como la devuelve GET /v1/orders/:id, por ejemplo:
//   { id: "ORD01J...", status: "processed", status_detail: "accredited",
//     total_paid_amount: "50.00", external_reference: "<id de mi pedido>",
//     transactions: { payments: [{ id: "PAY01J...", payment_method: { id: "master", ... } }] } }
async function sincronizarPedidoConMP(orderMP) {
    const pedidoId = orderMP.external_reference;
    if (!mongoose.isValidObjectId(pedidoId)) return null;

    const pago = orderMP.transactions?.payments?.[0];
    const metodo = pago?.payment_method;

    // 1. Datos de MercadoPago: se actualizan SIEMPRE (así el panel muestra lo último)
    const datosMP = {
        mpOrderId: orderMP.id,
        mpStatus: orderMP.status,
        mpStatusDetail: orderMP.status_detail,
    };
    if (orderMP.total_paid_amount) datosMP.mpPaidAmount = Number(orderMP.total_paid_amount);
    if (pago?.id) datosMP.paymentId = String(pago.id);
    if (metodo?.id) datosMP.paymentMethodId = metodo.id;
    if (metodo?.type) datosMP.paymentType = metodo.type;
    if (metodo?.installments) datosMP.installments = Number(metodo.installments);

    await Order.updateOne({ _id: pedidoId }, datosMP);

    // 2. Estado del pedido. Solo lo cambio si sigue "pendiente" (si el admin ya lo pasó
    //    a "en proceso" o "finalizado", no se lo piso). También si se canceló SOLO por
    //    estar abandonado: si al final lo pagaron, tiene que pasar a "pagado".
    const nuevoEstado = estadoSegunOrder(orderMP.status, orderMP.status_detail);
    if (nuevoEstado) {
        const resultado = await Order.updateOne(
            {
                _id: pedidoId,
                $or: [{ status: "pendiente" }, { status: "cancelado", canceladoPorAbandono: true }],
            },
            { status: nuevoEstado, canceladoPorAbandono: false }
        );

        // modifiedCount = 1 solo la PRIMERA vez que pasa a pagado:
        // así el stock se descuenta una sola vez aunque MP avise varias veces.
        if (nuevoEstado === "pagado" && resultado.modifiedCount === 1) {
            await descontarStock(await Order.findById(pedidoId));
        }
    }

    return Order.findById(pedidoId);
}

// Traduce el estado de la orden de MP a lo que muestra la página de resultado
function resultadoParaPantalla(status, statusDetail) {
    const estado = estadoSegunOrder(status, statusDetail);
    if (estado === "pagado") return "approved";
    if (estado === "cancelado") return "rejected";
    return "pending"; // todavía no se pagó
}

// ===========================================================
// GET /api/payments/verify-order/:orderId  (usuario logueado)
// ===========================================================
// La llama la página /payment/.../:orderId cuando el cliente vuelve de MercadoPago.
// Hace falta en localhost, donde el webhook de MercadoPago no llega.
async function verifyOrder(req, res) {
    try {
        const { orderId } = req.params;
        const pedido = mongoose.isValidObjectId(orderId) ? await Order.findById(orderId) : null;

        if (!pedido) {
            return res.status(404).send({ success: false, message: "No encontramos ese pedido" });
        }
        // Solo el dueño del pedido (o un admin) puede verlo
        if (req.user.role !== "admin" && pedido.userId.toString() !== req.user._id) {
            return res.status(403).send({ success: false, message: "Este pedido no es tuyo" });
        }
        if (!pedido.mpOrderId) {
            return res.status(400).send({ success: false, message: "Este pedido no tiene una orden de pago" });
        }

        const orderMP = await consultarOrdenMP(pedido.mpOrderId);
        const actualizado = await sincronizarPedidoConMP(orderMP);

        return res.status(200).send({
            success: true,
            status: resultadoParaPantalla(orderMP.status, orderMP.status_detail), // approved | pending | rejected
            mpStatus: orderMP.status,
            mpStatusDetail: orderMP.status_detail,
            paymentId: actualizado?.paymentId ?? null,
            orderId: actualizado?._id ?? null,
            orderStatus: actualizado?.status ?? null,
        });
    } catch (error) {
        console.error("Error al verificar la orden:", error.message, error.detalle ?? "");
        return res.status(500).send({ success: false, message: "No se pudo verificar el pago" });
    }
}

// ===========================================================
// POST /api/payments/webhook  (sin token: lo llama MercadoPago)
// ===========================================================
// Siempre respondemos 200; si no, MercadoPago reintenta la notificación.
async function webhook(req, res) {
    try {
        // MP puede mandar los datos en el body o en la query (?type=order&data.id=ORD...)
        const type = req.body?.type || req.query.type || req.query.topic;
        const id = req.body?.data?.id || req.query["data.id"] || req.query.id;

        if (type === "order" && id) {
            // Le preguntamos a MercadoPago cómo quedó la orden (no confiamos en lo que llega)
            const orderMP = await consultarOrdenMP(id);
            console.log(`Order ${orderMP.id}: ${orderMP.status} (${orderMP.status_detail}) — pedido ${orderMP.external_reference}`);
            await sincronizarPedidoConMP(orderMP);
        }
    } catch (error) {
        console.error("Error procesando el webhook de MercadoPago:", error.message);
    }

    return res.sendStatus(200);
}

export { verifyOrder, webhook };
