// Textos y medidas POR DEFECTO de la página de cada producto (ProductDetail),
// según la categoría que tiene el producto en MongoDB.
// Si en el admin le cargás textos o medidas propias a un producto, se usan esos.
// Si no, se usan estos (y también aparecen de ejemplo en el formulario del admin).

const DETALLES_POR_CATEGORIA = {
  "dtf-uv": {
    subtitulo: "Plancha a partir de 1/2 metro - Excelente adherencia",
    detallePrecio: "Cotización según medida",
    tituloMedidas: "Medidas de plancha",
    medidas: ["1/2 mt", "1 mt", "2 mts", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en jpg o pdf.",
  },
  "dtf-textil": {
    subtitulo: "Plancha a partir de 1/2 metro - Lista para estampar",
    detallePrecio: "Cotización según medida",
    tituloMedidas: "Medidas de plancha",
    medidas: ["1/2 mt", "1 mt", "2 mts", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en png con fondo transparente.",
  },
  "corporeos": {
    subtitulo: "Letras y logos corpóreos en acrílico, PVC o MDF",
    detallePrecio: "Cotización según medida",
    tituloMedidas: "Altura de las letras",
    medidas: ["10 cm", "20 cm", "30 cm", "Medida personalizada"],
    aviso: "Importante: Enviar el logo en vector (ai, pdf o svg).",
  },
  "banners": {
    subtitulo: "Banners roll up y de pie, listos para armar",
    detallePrecio: "Cotización según medida",
    tituloMedidas: "Medidas del banner",
    medidas: ["80 x 200 cm", "100 x 200 cm", "120 x 200 cm", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en pdf en buena calidad.",
  },
  "vinilos": {
    subtitulo: "Vinilos de corte e impresos para vidrieras, vehículos y paredes",
    detallePrecio: "Cotización el metro cuadrado",
    tituloMedidas: "Medidas del vinilo",
    medidas: ["50 x 50 cm", "100 x 50 cm", "100 x 100 cm", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en vector o pdf.",
  },
  "carteleria": {
    subtitulo: "Carteles a medida para tu local o emprendimiento",
    detallePrecio: "Cotización según medida",
    tituloMedidas: "Medidas del cartel",
    medidas: ["50 x 50 cm", "100 x 50 cm", "100 x 100 cm", "Medida personalizada"],
    aviso: "Importante: Enviar el logo o diseño en jpg o pdf.",
  },
  "gigantografias": {
    subtitulo: "Impresión en gran formato para que tu marca se vea desde lejos",
    detallePrecio: "Cotización el metro cuadrado",
    tituloMedidas: "Medidas de la lona",
    medidas: ["1 x 1 mt", "2 x 1 mts", "3 x 2 mts", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en jpg o pdf en buena calidad.",
  },
  "impresiones": {
    subtitulo: "Impresión digital de alta calidad",
    detallePrecio: "Cotización según tamaño y cantidad",
    tituloMedidas: "Tamaño de impresión",
    medidas: ["A4", "A3", "Súper A3", "Medida personalizada"],
    aviso: "Importante: Enviar el archivo en pdf.",
  },
}

// Se usa cuando el producto no tiene categoría o tiene una que no está en la lista
const DETALLES_GENERALES = {
  subtitulo: "Trabajo personalizado para tu marca o emprendimiento",
  detallePrecio: "Cotización según medida",
  tituloMedidas: "Medidas",
  medidas: ["Chica", "Mediana", "Grande", "Medida personalizada"],
  aviso: "Importante: Enviar el archivo en jpg o pdf.",
}

export function getDetallesProducto(categoria) {
  return DETALLES_POR_CATEGORIA[categoria] || DETALLES_GENERALES
}
