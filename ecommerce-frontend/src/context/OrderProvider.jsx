import { createContext, useEffect, useState } from "react"
import { useNavigate } from "react-router"
import Swal from "sweetalert2"
import api, { mensajeDeError } from "../services/api"
import { pedirDatosEnvio } from "../components/checkout/pedirDatosEnvio"

// OrderProvider maneja el estado global del carrito y las órdenes.
// Cualquier componente puede usarlo con: const { ... } = useOrder()
// (se envuelve la app con <OrderProvider> en main.jsx)

const OrderContext = createContext()

// Nombre con el que se guarda el carrito en el navegador,
// para que no se pierda al recargar la página
const CLAVE_GUARDADO = "ld-grafica-carrito"

function leerCarritoGuardado() {
  try {
    const guardado = localStorage.getItem(CLAVE_GUARDADO)
    const lista = guardado ? JSON.parse(guardado) : []
    if (!Array.isArray(lista)) return []

    // Descartamos productos viejos de MockAPI (su id era "1", "2"...).
    // Los de MongoDB tienen un _id de 24 caracteres hexadecimales.
    return lista.filter((item) => /^[a-f\d]{24}$/i.test(String(item.id)))
  } catch {
    return []
  }
}

const OrderProvider = ({ children }) => {
  const navigate = useNavigate()

  // Productos del carrito
  const [order, setOrder] = useState(leerCarritoGuardado)

  // Indica si el menú desplegable del carrito está abierto
  const [carritoAbierto, setCarritoAbierto] = useState(false)

  // true mientras se crea el pago y se redirige a MercadoPago (para deshabilitar el botón)
  const [procesandoPago, setProcesandoPago] = useState(false)

  // Cada vez que cambia el carrito, se guarda en el navegador
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(order))
    } catch {
      // Si el navegador no deja guardar, el carrito funciona igual
    }
  }, [order])

  // count y total se CALCULAN a partir de "order" cada vez que cambia.
  // Así nunca pueden quedar desincronizados (si fueran useState aparte,
  // habría que acordarse de actualizarlos en cada función).
  const count = order.reduce((suma, item) => suma + item.cantidad, 0)
  const total = order.reduce((suma, item) => suma + item.precio * item.cantidad, 0)

  // Agrega un producto. Si ya estaba (mismo producto, misma medida y mismo archivo),
  // suma las unidades. Si no estaba, lo agrega como una línea nueva.
  // Recibe: { id, nombre, imagen, precio, medida, cantidad?, personalizada?, archivo? }
  //   - cantidad: cuántas unidades (desde la página del producto se pueden elegir varias)
  //   - personalizada: { ancho, alto } en cm, si eligió "Medida personalizada"
  //   - archivo: { url, nombre } del diseño que subió el cliente
  function addItemToCart(producto) {
    const medida = producto.medida || ""
    const cantidadNueva = Math.max(1, Number(producto.cantidad) || 1)
    // El archivo va en la clave: el mismo producto con OTRO diseño es otra línea del carrito
    const clave = `${producto.id}-${producto.nombre}-${medida}-${producto.archivo?.url || ""}`

    setOrder((prevOrder) => {
      const yaEsta = prevOrder.some((item) => item.clave === clave)

      if (yaEsta) {
        return prevOrder.map((item) =>
          item.clave === clave ? { ...item, cantidad: item.cantidad + cantidadNueva } : item
        )
      }

      return [
        ...prevOrder,
        {
          clave,
          id: producto.id,
          nombre: producto.nombre,
          imagen: producto.imagen,
          precio: Number(producto.precio) || 0,
          medida,
          cantidad: cantidadNueva,
          personalizada: producto.personalizada,
          archivo: producto.archivo,
        },
      ]
    })

    // Se abre el desplegable para que se vea lo que se agregó
    setCarritoAbierto(true)
  }

  // Suma o resta unidades (cambio = 1 o -1). Si llega a 0, el producto se quita.
  function cambiarCantidad(clave, cambio) {
    setOrder((prevOrder) =>
      prevOrder
        .map((item) =>
          item.clave === clave ? { ...item, cantidad: item.cantidad + cambio } : item
        )
        .filter((item) => item.cantidad > 0)
    )
  }

  function quitarDelCarrito(clave) {
    setOrder((prevOrder) => prevOrder.filter((item) => item.clave !== clave))
  }

  // Vuelve el carrito a su estado inicial (count y total quedan en 0 solos)
  function clearCart() {
    setOrder([])
  }

  // Arma la orden con los items y el total, la manda al backend y limpia el carrito.
  // POST /api/orders — el token lo agrega el interceptor de services/api.js
  // Con { limpiar: false } no vacía el carrito (lo usa checkout, que lo vacía
  // recién cuando MercadoPago respondió bien).
  // "envio" son los datos de entrega del formulario (titular, DNI, dirección...)
  async function createOrder({ limpiar = true, envio } = {}) {
    const nuevaOrden = {
      items: order.map((item) => ({
        product: item.id, // el backend referencia al producto por su _id
        name: item.nombre,
        price: item.precio,
        quantity: item.cantidad,
        medida: item.medida || undefined,
        // El backend recalcula el precio con estos datos (no confía en "price")
        personalizada: item.personalizada,
        archivo: item.archivo,
      })),
      total,
      envio,
    }

    const response = await api.post("/orders", nuevaOrden)
    if (limpiar) clearCart()
    // El backend devuelve el pedido + el link de pago de MercadoPago (checkout_url)
    return { ...response.data.order, checkout_url: response.data.checkout_url }
  }

  // Paga con MercadoPago Checkout Pro, en UN solo pedido al backend:
  // 1. POST /api/orders guarda el pedido ("Pendiente de pago") y, en el mismo paso,
  //    crea la order de pago en MercadoPago y nos devuelve el checkout_url
  // 2. vacía el carrito y redirige al checkout_url
  // Cuando MercadoPago confirma el pago, el webhook pasa el pedido a "Pagado".
  async function checkout() {
    if (order.length === 0) return

    // Para pagar hay que estar logueado: el backend pide token.
    // Le damos a elegir: iniciar sesión o crear una cuenta. El carrito queda guardado,
    // y después del login/registro vuelve a esta misma página (?redirect=...).
    if (!localStorage.getItem("token")) {
      setCarritoAbierto(false)

      const eleccion = await Swal.fire({
        icon: "info",
        title: "¡Ya casi es tuyo!",
        text: "Para finalizar la compra ingresá con tu cuenta o creá una nueva. Tu carrito queda guardado.",
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: "Iniciar sesión",
        denyButtonText: "Crear cuenta",
        cancelButtonText: "Seguir mirando",
      })

      const volverA = encodeURIComponent(window.location.pathname + window.location.search)
      if (eleccion.isConfirmed) navigate(`/login?redirect=${volverA}`)
      if (eleccion.isDenied) navigate(`/register?redirect=${volverA}`)
      return
    }

    // Antes de pagar pedimos los datos de envío (titular, DNI, dirección...).
    // Cerramos el carrito para que el formulario se vea completo.
    setCarritoAbierto(false)
    const envio = await pedirDatosEnvio(total)

    // Si tocó "Volver al carrito", no seguimos y le volvemos a abrir el carrito
    if (!envio) {
      setCarritoAbierto(true)
      return
    }

    setProcesandoPago(true)

    try {
      // 1. Guardamos el pedido (con los datos de envío) y creamos el pago
      //    (sin vaciar el carrito todavía, por si falla)
      const pedido = await createOrder({ limpiar: false, envio })

      if (!pedido.checkout_url) {
        throw new Error("MercadoPago no devolvió el link de pago")
      }

      // 2. Todo salió bien: vaciamos el carrito y lo cerramos (como el profe)
      clearCart()
      setCarritoAbierto(false)

      // 3. Avisamos y, cuando se cierra el cartel, nos vamos a pagar a MercadoPago.
      //    El profe pone "¡Compra realizada!", pero en este momento todavía NO pagó:
      //    por eso el texto dice que el pedido se guardó y que falta pagar.
      //    Si toca el botón no espera los 2 segundos.
      await Swal.fire({
        icon: "success",
        title: "¡Pedido creado!",
        text: `Pedido #${String(pedido._id).slice(-6).toUpperCase()}. Te llevamos a Mercado Pago para pagar.`,
        timer: 2000,
        timerProgressBar: true,
        confirmButtonText: "Ir a pagar",
      })
      window.location.href = pedido.checkout_url
    } catch (error) {
      setProcesandoPago(false)

      const vencido = error.response?.status === 401
      await Swal.fire({
        icon: "error",
        title: "No se pudo iniciar el pago",
        text: vencido
          ? "Tu sesión venció. Volvé a iniciar sesión y tu carrito va a seguir ahí."
          : mensajeDeError(error, "Intentá de nuevo en unos minutos."),
      })
      if (vencido) navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
    }
  }

  return (
    <OrderContext.Provider
      value={{
        // Nombres que pide la consigna
        order,
        count,
        total,
        addItemToCart,
        clearCart,
        createOrder,
        checkout,
        procesandoPago,

        // Desplegable del carrito y funciones extra
        carritoAbierto,
        setCarritoAbierto,
        cambiarCantidad,
        quitarDelCarrito,

        // Nombres en español que ya usaban tus componentes (apuntan a lo mismo)
        items: order,
        totalItems: count,
        totalPrecio: total,
        agregarAlCarrito: addItemToCart,
        vaciarCarrito: clearCart,
      }}
    >
      {children}
    </OrderContext.Provider>
  )
}

export { OrderProvider, OrderContext }
