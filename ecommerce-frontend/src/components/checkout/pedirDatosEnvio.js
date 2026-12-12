import Swal from "sweetalert2"
import api from "../../services/api"
import { PROVINCIAS } from "../../data/provincias"
import "./DatosEnvio.css"

// Abre un cartel (SweetAlert) con el formulario de datos de envío.
// Devuelve los datos si el cliente toca "Ir a pagar", o null si cancela.
//
// Los últimos datos que usó se guardan en el navegador, así la próxima
// compra el formulario aparece ya completo.

const CLAVE_GUARDADO = "ld-grafica-datos-envio"

function leerDatosGuardados() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_GUARDADO)) || {}
  } catch {
    return {}
  }
}

function guardarDatos(datos) {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(datos))
  } catch {
    // Si el navegador no deja guardar, no pasa nada: la compra sigue igual
  }
}

// Como el formulario se arma con texto HTML, escapo los valores guardados.
// Así, si alguien escribió algo como <script>, se muestra como texto y no se ejecuta.
function escapar(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

const formatoPrecio = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 })

// Le pregunto al backend cuánto sale el envío (GET /api/orders/costo-envio).
// Si no contesta, sigo con 0: el backend igual cobra el costo correcto.
async function leerCostoEnvio() {
  try {
    const { data } = await api.get("/orders/costo-envio")
    return Number(data.costoEnvio) || 0
  } catch {
    return 0
  }
}

// totalProductos: el total del carrito, para mostrar cuánto queda con el envío
export async function pedirDatosEnvio(totalProductos = 0) {
  const previos = leerDatosGuardados()
  const costoEnvio = await leerCostoEnvio()
  const metodo = previos.metodo === "retiro" ? "retiro" : "envio"

  const opcionesProvincia = PROVINCIAS.map(
    (p) => `<option value="${escapar(p)}" ${p === previos.provincia ? "selected" : ""}>${escapar(p)}</option>`
  ).join("")

  const resultado = await Swal.fire({
    title: "Datos de envío",
    width: 640,
    confirmButtonText: "Ir a pagar",
    showCancelButton: true,
    cancelButtonText: "Volver al carrito",
    focusConfirm: false,
    html: `
      <form class="datos-envio" id="form-envio" novalidate>
        <div class="campo campo-completo">
          <label>¿Cómo lo recibís?</label>
          <div class="metodos">
            <label class="metodo">
              <input type="radio" name="metodo" value="envio" ${metodo === "envio" ? "checked" : ""}>
              Envío a domicilio ${costoEnvio > 0 ? `(+ ${formatoPrecio(costoEnvio)})` : ""}
            </label>
            <label class="metodo">
              <input type="radio" name="metodo" value="retiro" ${metodo === "retiro" ? "checked" : ""}>
              Retiro en el local
            </label>
          </div>
        </div>

        <div class="campo campo-completo">
          <label for="envio-titular">Nombre y apellido del titular</label>
          <input id="envio-titular" autocomplete="name" value="${escapar(previos.titular)}" placeholder="Quién recibe o retira el pedido">
        </div>

        <div class="campo">
          <label for="envio-dni">DNI</label>
          <input id="envio-dni" inputmode="numeric" value="${escapar(previos.dni)}" placeholder="Sin puntos">
        </div>

        <div class="campo">
          <label for="envio-telefono">Teléfono</label>
          <input id="envio-telefono" type="tel" autocomplete="tel" value="${escapar(previos.telefono)}" placeholder="Ej: 3482 123456">
        </div>

        <div class="campo campo-completo solo-envio">
          <label for="envio-direccion">Dirección (calle, número, piso, depto.)</label>
          <input id="envio-direccion" autocomplete="street-address" value="${escapar(previos.direccion)}">
        </div>

        <div class="campo solo-envio">
          <label for="envio-ciudad">Ciudad</label>
          <input id="envio-ciudad" autocomplete="address-level2" value="${escapar(previos.ciudad)}">
        </div>

        <div class="campo solo-envio">
          <label for="envio-cp">Código postal</label>
          <input id="envio-cp" autocomplete="postal-code" value="${escapar(previos.codigoPostal)}">
        </div>

        <div class="campo campo-completo solo-envio">
          <label for="envio-provincia">Provincia</label>
          <select id="envio-provincia">
            <option value="">Elegí una provincia</option>
            ${opcionesProvincia}
          </select>
        </div>

        <div class="campo campo-completo">
          <label for="envio-notas">Notas (opcional)</label>
          <textarea id="envio-notas" placeholder="Ej: tocar timbre 2B, horario para recibir...">${escapar(previos.notas)}</textarea>
        </div>

        <p class="campo-completo total-envio">Total a pagar: <strong id="envio-total"></strong></p>
      </form>
    `,

    // Cuando se abre el cartel: muestra u oculta la dirección según envío / retiro
    didOpen: (popup) => {
      const actualizar = () => {
        const elegido = popup.querySelector('input[name="metodo"]:checked')?.value
        popup.querySelectorAll(".solo-envio").forEach((campo) => {
          campo.hidden = elegido === "retiro"
        })
        // El total cambia según si se suma o no el costo del envío
        const total = totalProductos + (elegido === "retiro" ? 0 : costoEnvio)
        popup.querySelector("#envio-total").textContent = formatoPrecio(total)
      }
      popup.querySelectorAll('input[name="metodo"]').forEach((radio) => radio.addEventListener("change", actualizar))
      actualizar()
    },

    // Se ejecuta al tocar "Ir a pagar": valida y, si algo falta, no cierra el cartel
    preConfirm: () => {
      const popup = Swal.getPopup()
      const valor = (id) => popup.querySelector(`#${id}`)?.value.trim() || ""

      const datos = {
        metodo: popup.querySelector('input[name="metodo"]:checked')?.value || "envio",
        titular: valor("envio-titular"),
        dni: valor("envio-dni").replace(/\./g, ""),
        telefono: valor("envio-telefono"),
        direccion: valor("envio-direccion"),
        ciudad: valor("envio-ciudad"),
        codigoPostal: valor("envio-cp"),
        provincia: valor("envio-provincia"),
        notas: valor("envio-notas"),
      }

      // Las mismas reglas que valida el backend (orders.controller → validarEnvio)
      if (datos.titular.length < 3) return Swal.showValidationMessage("Completá el nombre del titular")
      if (!/^\d{7,9}$/.test(datos.dni)) return Swal.showValidationMessage("El DNI tiene que tener entre 7 y 9 números")
      if (datos.telefono.replace(/\D/g, "").length < 8) return Swal.showValidationMessage("Completá un teléfono válido")

      if (datos.metodo === "envio") {
        if (!datos.direccion) return Swal.showValidationMessage("Completá la dirección")
        if (!datos.ciudad) return Swal.showValidationMessage("Completá la ciudad")
        if (!datos.codigoPostal) return Swal.showValidationMessage("Completá el código postal")
        if (!datos.provincia) return Swal.showValidationMessage("Elegí la provincia")
      }

      return datos
    },
  })

  if (!resultado.isConfirmed) return null

  guardarDatos(resultado.value)
  return resultado.value
}
