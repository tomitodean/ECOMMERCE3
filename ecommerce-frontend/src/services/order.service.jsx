import api from "./api.js"

// Estados de un pedido: "valor" es lo que guarda el backend, "label" lo que se ve
export const ESTADOS_PEDIDO = [
  { valor: "pendiente", label: "Pendiente de pago" },
  { valor: "pagado", label: "Pagado" },
  { valor: "en-proceso", label: "En proceso" },
  { valor: "finalizado", label: "Finalizado" },
  { valor: "cancelado", label: "Cancelado" },
]

// Trae los pedidos -> GET /api/orders
// (el admin recibe todos; un cliente, solo los suyos)
export async function getOrders() {
  const response = await api.get("/orders")
  return response.data.orders
}

// Cambia el estado de un pedido -> PUT /api/orders/:id (solo admin)
export async function updateOrderStatus(id, status) {
  const response = await api.put(`/orders/${id}`, { status })
  return response.data.order
}

// Borra un pedido -> DELETE /api/orders/:id (solo admin)
export async function deleteOrder(id) {
  const response = await api.delete(`/orders/${id}`)
  return response.data.order
}
