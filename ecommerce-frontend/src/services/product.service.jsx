import api from "./api.js"

// El backend guarda los productos con nombres en inglés (name, price, image, category, _id)
// y los componentes usan nombres en español (nombre, precio, imagen, categoria, id).
// Esta función "traduce" cada producto para que los componentes no tengan que cambiar.
// ¿Está en promoción? Etiqueta "promocion" + un precio de promoción menor al precio normal
function enPromocion(p) {
  const promo = Number(p.precioPromocion) || 0
  return p.etiqueta === "promocion" && promo > 0 && promo < Number(p.price)
}

// PRECIO CON PROMOCIÓN para cualquier medida: baja en la misma proporción que el precio base.
// Ej: precio 20000, promoción 15000 (75%) → una medida de 28000 queda en 21000.
// Es la MISMA cuenta del backend (orders.controller → aplicarDescuento).
export function precioConPromocion(product, precio) {
  if (!product.precioPromocion) return precio
  return Math.round((precio * product.precioPromocion) / Number(product.precio))
}

export function adaptarProducto(p) {
  return {
    ...p,
    id: p._id,
    nombre: p.name,
    precio: p.price,
    descripcion: p.description,
    imagen: p.image,
    categoria: p.category,
    AtCreated: p.createdAt, // fecha de ingreso: la pone sola MongoDB (timestamps)
    destacado: Boolean(p.featured),
    // ETIQUETA que muestra la tarjeta: la que eligió el admin (Promoción, Más vendido, Nuevo).
    // Si no eligió ninguna pero es destacado, muestra "Destacado".
    etiqueta: p.etiqueta || (p.featured ? "destacado" : undefined),
    // PROMOCIÓN (misma regla que usa el backend al cobrar): vale solo si la etiqueta es
    // "promocion" y el precio de promoción es menor que el precio. Ej: 20000 → 15000.
    precioPromocion: enPromocion(p) ? Number(p.precioPromocion) : null,
    // % que se muestra en la tarjeta ("-25%"). Se calcula solo, el admin no lo carga.
    descuento: enPromocion(p) ? Math.round((1 - Number(p.precioPromocion) / Number(p.price)) * 100) : 0,
    // Los valores tal cual están en MongoDB, para el panel de admin
    etiquetaAdmin: p.etiqueta || "",
    precioPromocionAdmin: Number(p.precioPromocion) || 0,
  }
}

// Arma el FormData que espera el backend (multipart/form-data, para poder mandar la imagen).
// Recibe los datos del formulario del admin, con nombres en español.
function armarFormData(datos) {
  const formData = new FormData()

  if (datos.nombre !== undefined) formData.append("name", datos.nombre)
  if (datos.descripcion !== undefined) formData.append("description", datos.descripcion)
  if (datos.precio !== undefined && !Number.isNaN(datos.precio)) formData.append("price", datos.precio)
  if (datos.categoria) formData.append("category", datos.categoria)
  if (datos.stock !== undefined && !Number.isNaN(datos.stock)) formData.append("stock", datos.stock)
  if (datos.destacado !== undefined) formData.append("featured", datos.destacado ? "true" : "false")
  // Etiqueta ("" = ninguna, "promocion", "mas-vendido", "nuevo") y precio de promoción
  if (datos.etiqueta !== undefined) formData.append("etiqueta", datos.etiqueta ?? "")
  if (datos.precioPromocion !== undefined) {
    formData.append("precioPromocion", Number.isNaN(datos.precioPromocion) ? 0 : datos.precioPromocion || 0)
  }

  // Textos de la página del producto. Se mandan aunque estén vacíos:
  // vacío = la tienda usa el texto de la categoría.
  for (const campo of ["subtitulo", "detallePrecio", "tituloMedidas", "aviso"]) {
    if (datos[campo] !== undefined) formData.append(campo, datos[campo] ?? "")
  }
  // Medidas: el textarea del admin, una por línea ("1 mt = 28000"). El backend las separa.
  if (datos.medidasTexto !== undefined) formData.append("medidas", datos.medidasTexto ?? "")
  // Vacío (NaN) = 0 = sin medida personalizada. Así, si lo borrás al editar, se desactiva.
  if (datos.precioPorM2 !== undefined) {
    formData.append("precioPorM2", Number.isNaN(datos.precioPorM2) ? 0 : datos.precioPorM2 || 0)
  }

  // Si eligieron un archivo, se sube a Cloudinary. Si no, se puede mandar una URL.
  const archivo = datos.imagenArchivo?.[0]
  if (archivo) {
    formData.append("image", archivo)
  } else if (datos.imagen) {
    formData.append("image", datos.imagen)
  }

  return formData
}

// Trae productos -> GET /api/products
// "filtros" se convierte en query params: getProducts({ featured: true, limit: 3 })
// arma la URL /api/products?featured=true&limit=3 (axios lo hace solo con "params").
// Sin filtros trae todos. Devuelve solo la lista.
export async function getProducts(filtros = {}) {
  const response = await api.get("/products", { params: filtros })
  return response.data.products.map(adaptarProducto)
}

// Igual que getProducts, pero devuelve también los datos de paginación:
// { products, total, page, totalPages }
// Ej: buscarProductos({ qname: "vinilo", sort: "price", limit: 12, page: 1 })
export async function buscarProductos(filtros = {}) {
  // Sacamos los filtros vacíos para no mandar "?qname=&sort="
  const params = Object.fromEntries(
    Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== null && valor !== "")
  )

  const response = await api.get("/products", { params })
  const { products, total, page, totalPages } = response.data

  return {
    products: products.map(adaptarProducto),
    total,
    page,
    totalPages,
  }
}

// Trae un solo producto por su id -> GET /api/products/:id
export async function getProductById(id) {
  const response = await api.get(`/products/${id}`)
  return adaptarProducto(response.data.product)
}

// Crea un producto -> POST /api/products (solo admin, el token lo agrega api.js)
export async function createProduct(datos) {
  const response = await api.post("/products", armarFormData(datos))
  return adaptarProducto(response.data.product)
}

// Modifica un producto -> PUT /api/products/:id (solo admin)
export async function updateProduct(id, datos) {
  const response = await api.put(`/products/${id}`, armarFormData(datos))
  return adaptarProducto(response.data.product)
}

// Elimina un producto -> DELETE /api/products/:id (solo admin)
export async function deleteProduct(id) {
  const response = await api.delete(`/products/${id}`)
  return response.data.product
}

// Trae las categorías -> GET /api/categories
// Devuelve [] si todavía no cargaste ninguna.
export async function getCategories() {
  const response = await api.get("/categories")
  return response.data.categories
}

// Pasa las medidas del producto al texto del admin (una por línea):
// [{ nombre: "1 mt", precio: 28000 }] → "1 mt = 28000"
export function medidasATexto(medidas = []) {
  return medidas.map((m) => (m.precio !== undefined && m.precio !== null ? `${m.nombre} = ${m.precio}` : m.nombre)).join("\n")
}

// Sube el archivo (diseño) del cliente -> POST /api/uploads/archivo (hay que estar logueado)
// Devuelve { url, nombre }
export async function subirArchivoCliente(archivo) {
  const formData = new FormData()
  formData.append("archivo", archivo)
  // Los archivos pueden ser pesados: le doy más tiempo que a un pedido común
  const response = await api.post("/uploads/archivo", formData, { timeout: 120000 })
  return response.data.archivo
}
