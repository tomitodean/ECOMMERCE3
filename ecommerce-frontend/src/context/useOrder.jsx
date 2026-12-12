// Hook para usar el carrito / pedido en cualquier componente:
// const { items, totalItems, totalPrecio, agregarAlCarrito, ... } = useOrder()
import { useContext } from "react"
import { OrderContext } from "./OrderProvider"

const useOrder = () => {
  const context = useContext(OrderContext)

  if (!context) {
    throw new Error("useOrder tiene que usarse dentro de <OrderProvider>")
  }

  return context
}

export { useOrder }
