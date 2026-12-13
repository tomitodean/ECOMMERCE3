import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import Swal from "sweetalert2"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import {
  faArrowUpFromBracket,
  faChevronLeft,
  faCircleCheck,
  faCircleExclamation,
  faHeart as faHeartLleno,
  faMinus,
  faPlus,
  faSpinner,
  faXmark,
} from "@fortawesome/free-solid-svg-icons"
import { faHeart as faHeartVacio } from "@fortawesome/free-regular-svg-icons"
import { getProductById, subirArchivoCliente, precioConPromocion } from "../../services/product.service"
import { mensajeDeError } from "../../services/api"
import { useCart } from "../../context/CartContext"
import { useFavoritos } from "../../context/useFavoritos"
import { getDetallesProducto } from "../../data/detallesProducto.jsx"
import "./ProductDetail.css"

// Nombre especial de la opción "Medida personalizada" (ancho × alto)
const PERSONALIZADA = "Medida personalizada"

const formatoPrecio = (valor) => `$${Math.round(Number(valor) || 0).toLocaleString("es-AR")}`

// Arma la lista de medidas que se muestra en la página:
//   - Si el admin cargó medidas en el producto, uso esas (con su precio).
//   - Si no, uso las de la categoría (data/detallesProducto.jsx), que no tienen precio.
//   - Si el producto tiene precio por m², agrego al final "Medida personalizada".
function armarMedidas(product, detallesCategoria) {
  const lista = product.medidas?.length
    ? product.medidas.map((m) => ({ nombre: m.nombre, precio: m.precio ?? null }))
    : detallesCategoria.medidas.map((nombre) => ({ nombre, precio: null }))

  if (product.precioPorM2 > 0) {
    // Saco la "personalizada" que pueda venir en la lista y agrego la que calcula por m²
    return [...lista.filter((m) => !/personalizada/i.test(m.nombre)), { nombre: PERSONALIZADA, personalizada: true }]
  }
  return lista
}

// Precio de la medida personalizada: m² × precio por m², con el precio base como mínimo.
// Es la MISMA cuenta que hace el backend (orders.controller → precioSegunMedida).
function precioPersonalizado(product, ancho, alto) {
  const metrosCuadrados = (Number(ancho) * Number(alto)) / 10000 // cm² → m²
  return Math.max(Number(product.precio), Math.round(metrosCuadrados * product.precioPorM2))
}

function ProductDetail() {
  // El id sale de la URL. Ejemplo: en /products/3 el id es "3"
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(false)

  // Lo que elige la persona en la página
  const [medidaElegida, setMedidaElegida] = useState(null) // { nombre, precio, personalizada? }
  const [ancho, setAncho] = useState("") // cm, solo para la medida personalizada
  const [alto, setAlto] = useState("")
  const [cantidad, setCantidad] = useState(1)

  // Archivo del cliente: se sube a Cloudinary apenas lo elige
  const [archivo, setArchivo] = useState(null) // { url, nombre } cuando ya se subió
  const [subiendo, setSubiendo] = useState(false)

  // Aviso que aparece si se quiere agregar al carrito sin elegir una medida
  const [faltaMedida, setFaltaMedida] = useState("")

  const { agregarAlCarrito } = useCart()
  const { esFavorito: estaEnFavoritos, toggleFavorito } = useFavoritos()

  useEffect(() => {
    async function obtenerProducto() {
      setCargando(true)
      setError(false)

      // Al cambiar de producto se borra lo que se había elegido en el anterior
      setMedidaElegida(null)
      setAncho("")
      setAlto("")
      setCantidad(1)
      setArchivo(null)
      setFaltaMedida("")

      try {
        // GET /products/:id
        const data = await getProductById(id)
        setProduct(data)
      } catch (err) {
        console.error("Error al obtener el producto:", err)
        setError(true)
      } finally {
        setCargando(false)
      }
    }

    obtenerProducto()
  }, [id])

  // Sube el archivo apenas lo elige. Así, cuando toca "Agregar al carrito", ya está listo.
  async function elegirArchivo(e) {
    const elegido = e.target.files[0]
    e.target.value = "" // así puede volver a elegir el mismo archivo si quiere
    if (!elegido) return

    // Para subir archivos hay que estar logueado (el backend lo pide)
    if (!localStorage.getItem("token")) {
      const eleccion = await Swal.fire({
        icon: "info",
        title: "Iniciá sesión para subir tu archivo",
        text: "Así queda guardado con tu pedido.",
        showCancelButton: true,
        confirmButtonText: "Iniciar sesión",
        cancelButtonText: "Ahora no",
      })
      if (eleccion.isConfirmed) navigate(`/login?redirect=${encodeURIComponent(`/products/${id}`)}`)
      return
    }

    // Controlo antes de subir: tipo y tamaño (el backend también lo controla)
    if (!["image/jpeg", "image/png", "application/pdf"].includes(elegido.type)) {
      Swal.fire({ icon: "warning", title: "Formato no válido", text: "El archivo tiene que ser JPG, PNG o PDF." })
      return
    }
    if (elegido.size > 20 * 1024 * 1024) {
      Swal.fire({ icon: "warning", title: "Archivo muy pesado", text: "El archivo no puede pesar más de 20 MB." })
      return
    }

    setSubiendo(true)
    try {
      setArchivo(await subirArchivoCliente(elegido))
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "No se pudo subir el archivo",
        text: mensajeDeError(err, "Probá de nuevo en unos minutos."),
      })
    } finally {
      setSubiendo(false)
    }
  }

  function elegirMedida(medida) {
    setMedidaElegida(medida)
    setFaltaMedida("")
  }

  // Suma o resta unidades. Mínimo 1 y, si se sabe el stock, como máximo el stock.
  function cambiarCantidad(cambio) {
    const maximo = product.stock > 0 ? product.stock : 999
    setCantidad((actual) => Math.min(maximo, Math.max(1, actual + cambio)))
  }

  if (cargando) {
    return (
      <section className="detalle-producto">
        <p className="detalle-mensaje">Cargando producto...</p>
      </section>
    )
  }

  if (error || !product) {
    return (
      <section className="detalle-producto">
        <div className="detalle-mensaje">
          <h1>No encontramos el producto</h1>
          <p>Puede que ya no esté disponible o que el enlace esté mal escrito.</p>
          <Link to="/products" className="detalle-btn">
            Volver a productos
          </Link>
        </div>
      </section>
    )
  }

  // Textos de la página: los que cargó el admin en el producto o, si están vacíos,
  // los de la categoría (data/detallesProducto.jsx)
  const deLaCategoria = getDetallesProducto(product.categoria)
  const detalles = {
    subtitulo: product.subtitulo || deLaCategoria.subtitulo,
    detallePrecio: product.detallePrecio || deLaCategoria.detallePrecio,
    tituloMedidas: product.tituloMedidas || deLaCategoria.tituloMedidas,
    aviso: product.aviso || deLaCategoria.aviso,
  }
  const medidas = armarMedidas(product, deLaCategoria)

  // El corazón usa los favoritos guardados (cuenta o navegador), no un estado de esta página
  const esFavorito = estaEnFavoritos(product.id)

  // Con stock 0 se muestra "Sin stock" y no se puede agregar al carrito
  const sinStock = product.stock !== undefined && Number(product.stock) <= 0

  // ---- PRECIO: se recalcula cada vez que cambia la medida, el ancho/alto o la cantidad ----
  const esPersonalizada = Boolean(medidaElegida?.personalizada)
  const medidaPersonalizadaValida = esPersonalizada && Number(ancho) > 0 && Number(alto) > 0

  // PROMOCIÓN: si está en promoción, todos los precios bajan en la misma proporción
  // (ej: 20000 → 15000 es el 75%). La cuenta está en product.service → precioConPromocion.
  const descuento = Number(product.descuento) || 0 // solo para mostrar "-25%"
  const conDescuento = (precio) => precioConPromocion(product, precio)

  let precioLista = null // precio sin descuento. null = todavía no se puede saber (falta elegir)
  if (esPersonalizada) {
    if (medidaPersonalizadaValida) precioLista = precioPersonalizado(product, ancho, alto)
  } else if (medidaElegida) {
    precioLista = medidaElegida.precio ?? Number(product.precio)
  }
  const precioUnitario = precioLista !== null ? conDescuento(precioLista) : null

  // Antes de elegir: si las medidas tienen precios distintos, muestro "Desde" el más barato
  const preciosPosibles = medidas.filter((m) => !m.personalizada).map((m) => m.precio ?? Number(product.precio))
  const precioDesdeLista = Math.min(Number(product.precio), ...preciosPosibles)
  const precioDesde = conDescuento(precioDesdeLista)
  const hayPreciosDistintos = new Set([...preciosPosibles, Number(product.precio)]).size > 1 || product.precioPorM2 > 0

  const total = precioUnitario !== null ? precioUnitario * cantidad : null

  // Agrega el producto al carrito con la medida, la cantidad y el archivo
  function agregarProducto() {
    if (medidas.length > 0 && !medidaElegida) {
      setFaltaMedida("Elegí una medida antes de agregar al carrito.")
      return
    }
    if (esPersonalizada && !medidaPersonalizadaValida) {
      setFaltaMedida("Completá el ancho y el alto de tu medida personalizada.")
      return
    }
    if (subiendo) {
      setFaltaMedida("Esperá a que termine de subir tu archivo.")
      return
    }

    agregarAlCarrito({
      id: product.id,
      nombre: product.nombre,
      imagen: product.imagen,
      precio: precioUnitario ?? Number(product.precio),
      // Texto que se ve en el carrito y en el pedido
      medida: esPersonalizada ? `${ancho} x ${alto} cm (personalizada)` : medidaElegida?.nombre,
      // Con esto el backend vuelve a calcular el precio (no confía en el del navegador)
      personalizada: esPersonalizada ? { ancho: Number(ancho), alto: Number(alto) } : undefined,
      cantidad,
      archivo: archivo || undefined,
    })
  }

  return (
    <section className="detalle-producto">
      <Link to="/products" className="detalle-atras">
        <FontAwesomeIcon icon={faChevronLeft} />
        Atrás
      </Link>

      <div className="detalle-container">
        {/* IMAGEN */}
        <div className="detalle-imagen">
          <img src={product.imagen} alt={product.nombre} />
        </div>

        {/* NOMBRE, PRECIO, MEDIDAS Y BOTONES (a la derecha) */}
        <div className="detalle-info">
          <h1 className="detalle-nombre">{product.nombre}</h1>
          {detalles.subtitulo && <p className="detalle-bajada">{detalles.subtitulo}</p>}

          {/* El precio cambia según la medida elegida (aria-live: el lector de pantalla lo anuncia) */}
          {/* Precio anterior tachado + el % (solo si está en promoción) */}
          {descuento > 0 && (
            <p className="detalle-precio-anterior">
              <span className="precio-tachado">{formatoPrecio(precioLista ?? precioDesdeLista)}</span>
              <span className="porcentaje-descuento">-{descuento}%</span>
            </p>
          )}
          <p className="detalle-precio" aria-live="polite">
            {precioUnitario !== null
              ? formatoPrecio(precioUnitario)
              : `${hayPreciosDistintos ? "Desde " : ""}${formatoPrecio(precioDesde)}`}
          </p>
          {detalles.detallePrecio && <p className="detalle-precio-nota">{detalles.detallePrecio}</p>}

          {medidas.length > 0 && (
            <>
              <h2 className="detalle-titulo-medidas">{detalles.tituloMedidas}</h2>
              <div className="detalle-medidas">
                {medidas.map((medida) => {
                  const elegida = medidaElegida?.nombre === medida.nombre
                  return (
                    <button
                      key={medida.nombre}
                      type="button"
                      className={elegida ? "detalle-btn detalle-btn-elegido" : "detalle-btn"}
                      aria-pressed={elegida}
                      onClick={() => elegirMedida(medida)}
                    >
                      {medida.nombre}
                      {/* Si la medida tiene su propio precio, lo muestro en el botón */}
                      {medida.precio !== null && medida.precio !== undefined && (
                        <span className="detalle-btn-precio">{formatoPrecio(conDescuento(medida.precio))}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {/* MEDIDA PERSONALIZADA: ancho y alto en cm, el precio se calcula solo */}
          {esPersonalizada && (
            <div className="detalle-personalizada">
              <label>
                Ancho (cm)
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={ancho}
                  onChange={(e) => setAncho(e.target.value)}
                  placeholder="Ej: 80"
                />
              </label>
              <span className="detalle-personalizada-x">×</span>
              <label>
                Alto (cm)
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={alto}
                  onChange={(e) => setAlto(e.target.value)}
                  placeholder="Ej: 120"
                />
              </label>
              <p className="detalle-personalizada-nota">
                {formatoPrecio(product.precioPorM2)} el m²
                {medidaPersonalizadaValida &&
                  ` · ${((Number(ancho) * Number(alto)) / 10000).toLocaleString("es-AR", { maximumFractionDigits: 2 })} m²`}
              </p>
            </div>
          )}

          {faltaMedida && (
            <p className="detalle-falta-medida" role="alert">
              {faltaMedida}
            </p>
          )}

          {detalles.aviso && (
            <div className="detalle-aviso">
              <FontAwesomeIcon icon={faCircleExclamation} className="detalle-aviso-icono" />
              <p>{detalles.aviso}</p>
            </div>
          )}

          {/* CANTIDAD Y TOTAL: el total se va sumando según la cantidad */}
          {!sinStock && (
            <div className="detalle-cantidad">
              <span className="detalle-cantidad-label">Cantidad</span>
              <div className="detalle-cantidad-control">
                <button type="button" onClick={() => cambiarCantidad(-1)} disabled={cantidad <= 1} aria-label="Restar una unidad">
                  <FontAwesomeIcon icon={faMinus} />
                </button>
                <span aria-live="polite">{cantidad}</span>
                <button type="button" onClick={() => cambiarCantidad(1)} aria-label="Sumar una unidad">
                  <FontAwesomeIcon icon={faPlus} />
                </button>
              </div>
              <p className="detalle-total" aria-live="polite">
                Total: <strong>{total !== null ? formatoPrecio(total) : "—"}</strong>
              </p>
            </div>
          )}

          <div className="detalle-fila-carrito">
            {/* Sin stock no se puede agregar (el backend igual lo controla al pagar) */}
            <button
              type="button"
              className="detalle-btn detalle-btn-carrito"
              onClick={agregarProducto}
              disabled={sinStock}
              style={sinStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
            >
              {sinStock ? "Sin stock" : "Agregar al carrito"}
            </button>
            <button
              type="button"
              className={
                esFavorito
                  ? "detalle-btn-favorito detalle-btn-favorito-activo"
                  : "detalle-btn-favorito"
              }
              aria-pressed={esFavorito}
              aria-label={esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
              onClick={() => toggleFavorito(product)}
            >
              <FontAwesomeIcon icon={esFavorito ? faHeartLleno : faHeartVacio} />
            </button>
          </div>

          {/* SUBIR ARCHIVO: el input está oculto, se abre al tocar el botón.
              El archivo se sube a Cloudinary y queda guardado en el pedido. */}
          <input
            type="file"
            id="archivo-producto"
            className="detalle-input-archivo"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={elegirArchivo}
            disabled={subiendo}
          />
          <label htmlFor="archivo-producto" className="detalle-btn detalle-btn-archivo" aria-disabled={subiendo}>
            <FontAwesomeIcon icon={subiendo ? faSpinner : faArrowUpFromBracket} spin={subiendo} />
            {subiendo ? "Subiendo archivo…" : archivo ? "Cambiar archivo" : "Subir tu archivo"}
          </label>
          {archivo && (
            <p className="detalle-archivo-elegido">
              <FontAwesomeIcon icon={faCircleCheck} /> Archivo listo: <strong>{archivo.nombre}</strong>
              <button
                type="button"
                className="detalle-archivo-quitar"
                onClick={() => setArchivo(null)}
                aria-label="Quitar archivo"
                title="Quitar archivo"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </p>
          )}
        </div>

        {/* DESCRIPCIÓN (debajo de la imagen) */}
        <div className="detalle-extra">
          <h2 className="detalle-subtitulo-seccion">Descripción</h2>
          <p className="detalle-descripcion">{product.descripcion}</p>
        </div>
      </div>
    </section>
  )
}

export default ProductDetail
