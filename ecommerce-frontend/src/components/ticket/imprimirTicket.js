// Arma un ticket del pedido en una ventana nueva y abre el cuadro de impresión.
// Está pensado para impresora térmica (80 mm), pero también se ve bien en una hoja A4.
//
// Lo hago en una ventana aparte (y no imprimiendo la página del panel) para que
// en el papel salga SOLO el ticket, sin el menú, la tabla ni los botones.

const formatoPrecio = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })

const formatoFecha = (fecha) =>
  fecha
    ? new Date(fecha).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })
    : "—"

// Escapo el texto antes de meterlo en el HTML: los datos los escribe el cliente,
// y si alguien pone algo como <script> tiene que salir como texto, no ejecutarse.
function escapar(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// Medio de pago legible: "Mastercard crédito · 1 cuota"
const MARCAS = { master: "Mastercard", visa: "Visa", amex: "American Express", naranja: "Naranja",
  cabal: "Cabal", maestro: "Maestro", debvisa: "Visa débito", debmaster: "Mastercard débito",
  pagofacil: "Pago Fácil", rapipago: "Rapipago", account_money: "Dinero en Mercado Pago" }
const TIPOS = { credit_card: "crédito", debit_card: "débito", ticket: "efectivo", account_money: "" }

export function nombreMedioDePago(order) {
  const marca = MARCAS[order.paymentMethodId] || order.paymentMethodId || ""
  const tipo = TIPOS[order.paymentType] ?? ""
  const cuotas = order.installments ? ` · ${order.installments} ${order.installments === 1 ? "cuota" : "cuotas"}` : ""
  return `${marca} ${tipo}`.trim() + cuotas
}

// Número corto del pedido: los últimos 6 caracteres del _id, en mayúsculas
export const numeroPedido = (id) => String(id || "").slice(-6).toUpperCase()

export function imprimirTicket(order, nombreEstado = (estado) => estado) {
  const envio = order.envio || {}
  const esRetiro = envio.metodo === "retiro"

  const filas = order.items
    .map(
      (item) => `
        <tr>
          <td>
            ${item.quantity} × ${escapar(item.name)}
            ${item.medida ? `<div class="medida">${escapar(item.medida)}</div>` : ""}
            ${item.archivo?.nombre ? `<div class="medida">Archivo: ${escapar(item.archivo.nombre)}</div>` : ""}
          </td>
          <td class="derecha">${formatoPrecio(item.price * item.quantity)}</td>
        </tr>`
    )
    .join("")

  const datosEntrega = order.envio
    ? `
      <p><strong>Titular:</strong> ${escapar(envio.titular)}</p>
      <p><strong>DNI:</strong> ${escapar(envio.dni)}</p>
      <p><strong>Teléfono:</strong> ${escapar(envio.telefono)}</p>
      ${
        esRetiro
          ? `<p><strong>Retira en el local</strong></p>`
          : `
            <p><strong>Dirección:</strong> ${escapar(envio.direccion)}</p>
            <p>${escapar(envio.ciudad)}, ${escapar(envio.provincia)} (CP ${escapar(envio.codigoPostal)})</p>`
      }
      ${envio.notas ? `<p><strong>Notas:</strong> ${escapar(envio.notas)}</p>` : ""}`
    : `<p>Este pedido se hizo antes de que existiera el formulario de envío.</p>`

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Pedido #${numeroPedido(order._id)} - LD Gráfica</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: "Courier New", monospace;
      font-size: 12px;
      color: #000;
      width: 76mm;
      margin: 0 auto;
      padding: 4mm 0;
    }
    h1 { font-size: 18px; text-align: center; margin: 0; letter-spacing: 1px; }
    .centro { text-align: center; }
    .chico { font-size: 11px; }
    h2 {
      font-size: 12px;
      margin: 10px 0 4px;
      padding-bottom: 2px;
      border-bottom: 1px dashed #000;
      text-transform: uppercase;
    }
    p { margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 3px 0; vertical-align: top; }
    .derecha { text-align: right; white-space: nowrap; padding-left: 6px; }
    .medida { font-size: 11px; }
    .total td {
      border-top: 1px dashed #000;
      padding-top: 6px;
      font-size: 15px;
      font-weight: bold;
    }
    .pie { margin-top: 12px; text-align: center; font-size: 11px; }
    @page { margin: 0; }
  </style>
</head>
<body>
  <h1>LD GRÁFICA</h1>
  <p class="centro chico">Reconquista, Santa Fe · ldgrafica.com</p>

  <h2>Pedido #${numeroPedido(order._id)}</h2>
  <p><strong>Fecha:</strong> ${formatoFecha(order.createdAt)}</p>
  <p><strong>Estado:</strong> ${escapar(nombreEstado(order.status))}</p>

  <h2>Cliente</h2>
  <p>${escapar(order.userId?.name || "Usuario eliminado")}</p>
  <p class="chico">${escapar(order.userId?.email || "")}</p>

  <h2>${esRetiro ? "Retiro" : "Envío"}</h2>
  ${datosEntrega}

  <h2>Productos</h2>
  <table>
    ${filas}
    ${order.costoEnvio > 0 ? `<tr><td>Envío a domicilio</td><td class="derecha">${formatoPrecio(order.costoEnvio)}</td></tr>` : ""}
    <tr class="total">
      <td>TOTAL</td>
      <td class="derecha">${formatoPrecio(order.total)}</td>
    </tr>
  </table>

  <p class="pie">¡Gracias por tu compra!</p>

  <script>
    // Abre el cuadro de impresión apenas carga, y cierra la ventana al terminar
    window.onload = () => window.print();
    window.onafterprint = () => window.close();
  </script>
</body>
</html>`

  const ventana = window.open("", "_blank", "width=420,height=640")
  if (!ventana) return false // el navegador bloqueó la ventana emergente

  ventana.document.open()
  ventana.document.write(html)
  ventana.document.close()
  return true
}
