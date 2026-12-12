import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faCircleCheck, faCircleXmark, faClock, faSpinner } from "@fortawesome/free-solid-svg-icons"
import api from "../../services/api"
import { textoDetalleMP } from "../../data/estadosMercadoPago"
import "../../components/user-form/UserForm.css"
import "../auth/Auth.css"

// ===========================================================
// PÁGINA DE RESULTADO DEL PAGO
// ===========================================================
// Es la página a la que vuelve el cliente después de pagar en MercadoPago.
// (Es lo mismo que getOrderPayments en el ejemplo del profe.)
//
// ¿Por qué no alcanza con mostrar "¡Pago aprobado!" y listo?
// Porque cualquiera puede escribir a mano /payment/success en el navegador sin
// haber pagado. Por eso NO confío en la URL: le pregunto al backend, y el backend
// le pregunta a MercadoPago cómo quedó el pago de verdad.

// Textos de cada resultado. Los dejo en un objeto (y no en 3 componentes distintos)
// porque las 3 pantallas son iguales: solo cambian el ícono, el color y el texto.
const RESULTADOS = {
  success: {
    icono: faCircleCheck,
    color: "#2e9e5b",
    titulo: "¡Pago aprobado!",
    texto: "Gracias por tu compra. Ya recibimos tu pedido y nos vamos a poner en contacto para coordinar la entrega.",
  },
  failure: {
    icono: faCircleXmark,
    color: "#d64545",
    titulo: "El pago fue rechazado",
    texto: "No se pudo completar el pago. Podés intentar de nuevo con otro medio de pago.",
  },
  pending: {
    icono: faClock,
    color: "#e0a100",
    titulo: "Pago pendiente",
    texto: "Tu pago está pendiente de acreditación. Te avisamos apenas se confirme.",
  },
}

// El backend me responde approved / pending / rejected (ya traducido desde el
// estado de la orden de MP: processed, action_required, failed...).
// Esta función lo pasa a una de MIS 3 pantallas.
function pantallaSegunEstado(status) {
  if (status === "approved") return "success"
  if (status === "pending" || status === "in_process" || status === "authorized") return "pending"
  return "failure" // cualquier otra cosa la tomo como rechazado, por las dudas
}

// Una sola página para los 3 casos: en App.jsx se le pasa estado="success" | "failure" | "pending"
// según a qué URL volvió MercadoPago (success_url, failure_url o pending_url).
function PaymentResult({ estado }) {
  // useParams lee la parte variable de la ruta. Como en el backend armé la URL de
  // retorno como /payment/success/<id del pedido>, acá recibo ese id (igual que el profe).
  const { orderId } = useParams()

  // Un _id de MongoDB tiene 24 caracteres hexadecimales (0-9 y a-f).
  // Lo controlo antes de usarlo, así si alguien escribe cualquier cosa en la URL
  // ni siquiera molesto al backend.
  const hayPedido = /^[a-f\d]{24}$/i.test(orderId || "")

  // N° de operación que muestro al final: me lo devuelve el backend (ej: "PAY01J67...")
  const [paymentId, setPaymentId] = useState(null)

  // Motivo que informa MercadoPago (ej: "La tarjeta no tiene fondos suficientes").
  // Lo muestro para que el cliente sepa qué hacer si se rechazó.
  const [detalle, setDetalle] = useState("")

  // Mientras verifico muestro "Verificando..." (con un spinner), así el cliente
  // no ve "¡Pago aprobado!" y medio segundo después "Rechazado".
  const [verificando, setVerificando] = useState(hayPedido)
  const [pantalla, setPantalla] = useState(estado)

  // useEffect: se ejecuta cuando la página aparece (y si cambia el pedido).
  // Acá le pregunto al backend cómo quedó el pago. El backend consulta a MercadoPago
  // y, si se aprobó, pasa el pedido a "pagado".
  // Esto es importante en localhost: ahí MercadoPago no puede avisarle al backend
  // (el webhook no llega a una compu), así que esta consulta es la que actualiza el pedido.
  useEffect(() => {
    // Si no hay nada para verificar (ej: volvió sin pagar), muestro la pantalla de la ruta
    if (!hayPedido) {
      setPantalla(estado)
      setVerificando(false)
      return
    }

    // "cancelado" evita un error si el cliente se va de la página antes de que
    // llegue la respuesta: en ese caso no actualizo un componente que ya no existe.
    let cancelado = false
    setVerificando(true)

    // A diferencia del profe, hago el pedido ADENTRO del useEffect (y no en una función
    // afuera). Así React no muestra el aviso "missing dependency".
    // El backend busca el pedido, consulta su orden en MercadoPago (GET /v1/orders/:id)
    // y actualiza el pedido. Me devuelve approved / pending / rejected.
    api
      .get(`/payments/verify-order/${orderId}`)
      .then((res) => {
        if (cancelado) return
        const pantallaMP = pantallaSegunEstado(res.data.status)

        // Caso especial: si volvió a la página de "rechazado" y MercadoPago dice que
        // todavía no se pagó, es porque tocó "Volver" sin pagar: muestro "rechazado"
        // y no "pendiente" (que confundiría al cliente).
        setPantalla(pantallaMP === "pending" && estado === "failure" ? "failure" : pantallaMP)

        // Uso los datos que manda el backend (que ya consultó a MercadoPago)
        if (res.data.paymentId) setPaymentId(res.data.paymentId)
        if (res.data.mpStatusDetail) setDetalle(textoDetalleMP(res.data.mpStatusDetail))
      })
      .catch((error) => {
        // Si no se pudo verificar (ej: sesión vencida, backend apagado),
        // muestro la pantalla de la ruta en vez de dejar la página trabada.
        // No uso un Swal de error como el profe porque el cliente igual ve un resultado.
        console.error("No se pudo verificar el pago:", error)
        if (!cancelado) setPantalla(estado)
      })
      .finally(() => {
        // Pase lo que pase, saco el "Verificando..."
        if (!cancelado) setVerificando(false)
      })

    // Esta función la ejecuta React cuando el cliente se va de la página
    return () => {
      cancelado = true
    }
    // Todo lo que uso adentro del useEffect va en esta lista (por eso no hay aviso amarillo)
  }, [orderId, hayPedido, estado])

  const resultado = RESULTADOS[pantalla] || RESULTADOS.failure

  return (
    <section className="auth-page">
      <div className="auth-card auth-card-chica" style={{ textAlign: "center" }}>
        {verificando ? (
          <>
            <FontAwesomeIcon icon={faSpinner} spin style={{ fontSize: "3.5rem", color: "#888" }} />
            <h1 className="auth-titulo">Verificando tu pago…</h1>
            <p className="auth-subtitulo">Esto tarda unos segundos.</p>
          </>
        ) : (
          <>
            <FontAwesomeIcon icon={resultado.icono} style={{ fontSize: "3.5rem", color: resultado.color }} />
            <h1 className="auth-titulo">{resultado.titulo}</h1>
            <p className="auth-subtitulo">{resultado.texto}</p>

            {/* El motivo lo muestro solo si NO se aprobó: si salió bien, no hace falta */}
            {detalle && pantalla !== "success" && (
              <p className="auth-subtitulo">
                Motivo: <strong>{detalle}</strong>
              </p>
            )}
            {/* Número corto del pedido (últimos 6 caracteres), el mismo que sale en el ticket */}
            {hayPedido && (
              <p className="auth-subtitulo">
                Pedido: <strong>#{orderId.slice(-6).toUpperCase()}</strong>
              </p>
            )}
            {paymentId && (
              <p className="auth-subtitulo">
                N° de operación: <strong>{paymentId}</strong>
              </p>
            )}

            <div className="user-form-actions" style={{ justifyContent: "center" }}>
              <Link to="/products" className="user-form-btn">
                {pantalla === "failure" ? "Volver a la tienda" : "Seguir comprando"}
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default PaymentResult
