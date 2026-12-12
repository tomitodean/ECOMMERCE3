import { useEffect, useState } from "react"
import { Link } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faRotateRight, faCreditCard } from "@fortawesome/free-solid-svg-icons"
import { getOrders, ESTADOS_PEDIDO } from "../../services/order.service"
import { mensajeDeError } from "../../services/api"
import { numeroPedido } from "../../components/ticket/imprimirTicket"
import "./MisPedidos.css"

// ===========================================================
// MIS PEDIDOS (cliente logueado)
// ===========================================================
// Usa la MISMA ruta que el panel de admin (GET /api/orders): el backend se fija en el
// token y a un cliente le devuelve solo sus pedidos. No hizo falta una ruta nueva.

const formatoPrecio = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })

const formatoFecha = (fecha) =>
  fecha ? new Date(fecha).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"

// "pendiente" → "Pendiente de pago" (los nombres lindos están en order.service)
const nombreEstado = (valor) => ESTADOS_PEDIDO.find((e) => e.valor === valor)?.label || valor

function MisPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  async function cargarPedidos() {
    setCargando(true)
    setError("")
    try {
      setPedidos(await getOrders())
    } catch (err) {
      setError(mensajeDeError(err, "No pudimos cargar tus pedidos."))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarPedidos()
  }, [])

  return (
    <section className="mis-pedidos">
      <div className="mis-pedidos-header">
        <h1>Mis pedidos</h1>
        <button type="button" className="mis-pedidos-actualizar" onClick={cargarPedidos} disabled={cargando}>
          <FontAwesomeIcon icon={faRotateRight} spin={cargando} /> Actualizar
        </button>
      </div>

      {cargando && pedidos.length === 0 && <p className="mis-pedidos-mensaje">Cargando tus pedidos…</p>}
      {error && <p className="mis-pedidos-mensaje">{error}</p>}

      {!cargando && !error && pedidos.length === 0 && (
        <div className="mis-pedidos-mensaje">
          <p>Todavía no hiciste ningún pedido.</p>
          <Link to="/products" className="btn-agregar">
            Ver productos
          </Link>
        </div>
      )}

      <div className="mis-pedidos-lista">
        {pedidos.map((pedido) => {
          // Si quedó "pendiente" y tiene el link de MercadoPago guardado, puede terminar
          // de pagar sin armar el carrito de nuevo (para eso guardamos el checkout_url).
          const puedePagar = pedido.status === "pendiente" && pedido.checkout_url
          const envio = pedido.envio

          return (
            <article key={pedido._id} className="pedido-card">
              <header className="pedido-card-header">
                <div>
                  <h2>Pedido #{numeroPedido(pedido._id)}</h2>
                  <p className="pedido-fecha">{formatoFecha(pedido.createdAt)}</p>
                </div>
                <span className={`pedido-estado estado-${pedido.status}`}>{nombreEstado(pedido.status)}</span>
              </header>

              <ul className="pedido-items">
                {pedido.items.map((item, i) => (
                  <li key={i}>
                    <span>
                      {item.quantity} × {item.name}
                      {item.medida && <small> · {item.medida}</small>}
                      {item.archivo?.nombre && <small> · 📎 {item.archivo.nombre}</small>}
                    </span>
                    <span>{formatoPrecio(item.price * item.quantity)}</span>
                  </li>
                ))}
                {pedido.costoEnvio > 0 && (
                  <li>
                    <span>Envío a domicilio</span>
                    <span>{formatoPrecio(pedido.costoEnvio)}</span>
                  </li>
                )}
              </ul>

              <footer className="pedido-card-footer">
                <p className="pedido-entrega">
                  {!envio
                    ? "—"
                    : envio.metodo === "retiro"
                      ? "Retiro en el local"
                      : `Envío a ${envio.direccion}, ${envio.ciudad}`}
                </p>
                <p className="pedido-total">
                  Total: <strong>{formatoPrecio(pedido.total)}</strong>
                </p>
              </footer>

              {puedePagar && (
                <a href={pedido.checkout_url} className="btn-agregar pedido-pagar">
                  <FontAwesomeIcon icon={faCreditCard} /> Completar pago
                </a>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default MisPedidos
