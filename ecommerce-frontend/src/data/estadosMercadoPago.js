// Explicación en castellano de cada "status_detail" que devuelve MercadoPago
// al consultar una orden (GET /v1/orders/:id). Sacado de la documentación de MP.
// Lo usan el panel de pedidos, el ticket y la página de resultado del pago.
export const DETALLES_MP = {
  accredited: "Pago acreditado",
  refunded: "El pago fue devuelto",
  partially_refunded: "El pago fue devuelto en parte",
  waiting_capture: "Pago autorizado, falta capturarlo",
  waiting_retry: "Cobro fallido, MercadoPago lo va a reintentar",
  waiting_payment: "Esperando el pago",
  bad_filled_card_data: "Datos de la tarjeta mal cargados",
  invalid_card_token: "Datos de la tarjeta inválidos",
  high_risk: "Rechazado por prevención de fraude",
  rejected_by_issuer: "Rechazado: el banco pide autorización",
  required_call_for_authorize: "Rechazado por el banco emisor de la tarjeta",
  max_attempts_exceeded: "Se superó la cantidad de intentos",
  card_disabled: "La tarjeta está inhabilitada",
  card_insufficient_amount: "La tarjeta no tiene fondos suficientes",
  insufficient_amount: "Saldo insuficiente",
  amount_limit_exceeded: "El monto supera el límite de la tarjeta",
  invalid_installments: "Error con las cuotas elegidas",
  processing_error: "Error al procesar el pago",
  pending_review_manual: "Pendiente de revisión manual",
  in_process: "El pago se está procesando",
  canceled: "La orden fue cancelada",
  expired: "La orden venció",
}

// Si llega un detalle que no está en la lista, muestro el código tal cual
export const textoDetalleMP = (detalle) => DETALLES_MP[detalle] || detalle || ""
