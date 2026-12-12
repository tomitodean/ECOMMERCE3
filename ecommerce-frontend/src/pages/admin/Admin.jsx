import { useEffect, useState } from "react"
import Swal from "sweetalert2"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faTrashCan, faRotateRight, faPrint, faPaperclip } from "@fortawesome/free-solid-svg-icons"
import { getOrders, updateOrderStatus, deleteOrder, ESTADOS_PEDIDO } from "../../services/order.service"
import { mensajeDeError } from "../../services/api"
import { imprimirTicket, numeroPedido, nombreMedioDePago } from "../../components/ticket/imprimirTicket"
import { textoDetalleMP } from "../../data/estadosMercadoPago"
import "./Admin.css"

// Formatos para mostrar precio y fecha al estilo argentino
const formatoPrecio = (valor) =>
    Number(valor || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })

const formatoFecha = (fecha) => (fecha ? new Date(fecha).toLocaleDateString("es-AR") : "—")

// Página "Pedidos" del panel de administración.
// Lee los pedidos reales de MongoDB (GET /api/orders), permite cambiar el estado
// (PUT /api/orders/:id) y borrar (DELETE /api/orders/:id).
function Admin() {
    const [orders, setOrders] = useState([])
    const [cargando, setCargando] = useState(true)

    async function obtenerPedidos() {
        setCargando(true)
        try {
            const data = await getOrders()
            setOrders(data)
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "No se pudieron cargar los pedidos",
                text: mensajeDeError(error),
            })
        } finally {
            setCargando(false)
        }
    }

    useEffect(() => {
        obtenerPedidos()
    }, [])

    // EDITAR: al elegir otro estado en el select, se guarda en el backend
    async function cambiarEstado(id, nuevoEstado) {
        try {
            const actualizado = await updateOrderStatus(id, nuevoEstado)

            // Reemplazamos en la tabla el pedido viejo por el actualizado
            setOrders((prev) => prev.map((order) => (order._id === id ? actualizado : order)))

            Swal.fire({
                icon: "success",
                title: "Estado actualizado",
                toast: true,
                position: "top-end",
                timer: 1800,
                showConfirmButton: false,
            })
        } catch (error) {
            Swal.fire({ icon: "error", title: "No se pudo actualizar", text: mensajeDeError(error) })
        }
    }

    // IMPRIMIR: abre el ticket del pedido en una ventana nueva, lista para imprimir
    function imprimirPedido(order) {
        // Paso una función para mostrar el estado con su nombre lindo ("Pendiente de pago")
        const nombreEstado = (valor) => ESTADOS_PEDIDO.find((e) => e.valor === valor)?.label || valor
        const seAbrio = imprimirTicket(order, nombreEstado)

        if (!seAbrio) {
            Swal.fire({
                icon: "info",
                title: "No se pudo abrir el ticket",
                text: "El navegador bloqueó la ventana emergente. Permitilas para este sitio y probá de nuevo.",
            })
        }
    }

    // BORRAR: pide confirmación y lo elimina del backend
    async function borrarPedido(order) {
        const confirmacion = await Swal.fire({
            icon: "warning",
            title: "¿Borrar este pedido?",
            text: `Pedido de ${order.userId?.name || "cliente"} por ${formatoPrecio(order.total)}. No se puede deshacer.`,
            showCancelButton: true,
            confirmButtonText: "Sí, borrar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#d33",
        })
        if (!confirmacion.isConfirmed) return

        try {
            await deleteOrder(order._id)
            setOrders((prev) => prev.filter((o) => o._id !== order._id))
            Swal.fire({ icon: "success", title: "Pedido eliminado", timer: 1500, showConfirmButton: false })
        } catch (error) {
            Swal.fire({ icon: "error", title: "No se pudo borrar", text: mensajeDeError(error) })
        }
    }

    return (
        <main className="content">
            {/* HEADER */}
            <div className="header-panel">
                <div className="header-info">
                    <h1>Pedidos</h1>
                    <p>{cargando ? "Cargando..." : `${orders.length} pedido(s)`}</p>
                </div>
                <button type="button" className="btn-add" onClick={obtenerPedidos} disabled={cargando}>
                    <FontAwesomeIcon icon={faRotateRight} /> Actualizar
                </button>
            </div>

            {/* TABLA */}
            <section className="table-box">
                <div className="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>N°</th>
                                <th>Foto</th>
                                <th>Descripción del producto</th>
                                <th>Cliente</th>
                                <th>Email</th>
                                <th>Entrega</th>
                                <th>Medida</th>
                                <th>Cantidad</th>
                                <th>Fecha</th>
                                <th>Precio</th>
                                <th>Estado</th>
                                <th>Pago</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!cargando && orders.length === 0 && (
                                <tr>
                                    <td colSpan={13} style={{ textAlign: "center" }}>
                                        Todavía no hay pedidos.
                                    </td>
                                </tr>
                            )}

                            {orders.map((order) => (
                                <tr key={order._id}>
                                    <td>#{numeroPedido(order._id)}</td>
                                    <td>
                                        {order.items[0]?.image ? (
                                            <img src={order.items[0].image} alt={order.items[0].name} />
                                        ) : (
                                            "—"
                                        )}
                                    </td>

                                    {/* Un pedido puede tener varios productos: uno por línea */}
                                    <td>
                                        {order.items.map((item, i) => (
                                            <div key={i}>
                                                {item.name}
                                                {/* Diseño que mandó el cliente: se abre en otra pestaña para descargarlo */}
                                                {item.archivo?.url && (
                                                    <div>
                                                        <a
                                                            href={item.archivo.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="link-archivo"
                                                            title={item.archivo.nombre}
                                                        >
                                                            <FontAwesomeIcon icon={faPaperclip} /> Ver archivo
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </td>
                                    <td>{order.userId?.name || "Usuario eliminado"}</td>
                                    <td>{order.userId?.email || "—"}</td>
                                    {/* Datos de envío: quién recibe y a dónde (o si lo retira en el local) */}
                                    <td>
                                        {order.envio ? (
                                            <>
                                                <div>{order.envio.titular}</div>
                                                <div>{order.envio.telefono}</div>
                                                {order.envio.metodo === "retiro" ? (
                                                    <div><strong>Retira en el local</strong></div>
                                                ) : (
                                                    <div>
                                                        {order.envio.direccion}, {order.envio.ciudad}
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            "—"
                                        )}
                                    </td>
                                    <td>
                                        {order.items.map((item, i) => (
                                            <div key={i}>{item.medida || "—"}</div>
                                        ))}
                                    </td>
                                    <td>
                                        {order.items.map((item, i) => (
                                            <div key={i}>{item.quantity}</div>
                                        ))}
                                    </td>
                                    <td>{formatoFecha(order.createdAt)}</td>
                                    <td>{formatoPrecio(order.total)}</td>
                                    <td>
                                        <select
                                            className="status-select"
                                            value={order.status || "pendiente"}
                                            onChange={(e) => cambiarEstado(order._id, e.target.value)}
                                            aria-label="Estado del pedido"
                                        >
                                            {ESTADOS_PEDIDO.map((estado) => (
                                                <option key={estado.valor} value={estado.valor}>
                                                    {estado.label}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    {/* Si MercadoPago ya informó el pago, mostramos con qué pagó */}
                                    <td>
                                        <div>{order.paymentMethod || "Mercado Pago"}</div>
                                        {order.paymentMethodId && <div>{nombreMedioDePago(order)}</div>}
                                        {order.mpStatusDetail && <div>{textoDetalleMP(order.mpStatusDetail)}</div>}
                                    </td>
                                    <td className="acciones">
                                        <button
                                            type="button"
                                            className="btn-edit"
                                            aria-label="Imprimir ticket del pedido"
                                            title="Imprimir ticket"
                                            onClick={() => imprimirPedido(order)}
                                        >
                                            <FontAwesomeIcon icon={faPrint} />
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-delete"
                                            aria-label="Borrar pedido"
                                            onClick={() => borrarPedido(order)}
                                        >
                                            <FontAwesomeIcon icon={faTrashCan} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </main>
    )
}

export default Admin
