// El carrito ahora vive en OrderProvider.jsx y useOrder.jsx.
// Este archivo queda para que los componentes que todavía usan useCart() sigan funcionando.
import { OrderProvider } from "./OrderProvider"
import { useOrder } from "./useOrder"

const CartProvider = OrderProvider
const useCart = useOrder

export { CartProvider, useCart }
