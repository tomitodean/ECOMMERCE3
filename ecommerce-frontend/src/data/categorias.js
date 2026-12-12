// Categorías de la tienda. Es la ÚNICA lista: la usan el menú "Productos" del Header,
// el catálogo (/products?category=...) y el formulario de productos del admin.
// Para agregar una categoría nueva, se agrega acá y aparece en los tres lugares.
//   value: lo que se guarda en el producto (y viaja en la URL)
//   label: el nombre que se ve
export const CATEGORIAS = [
  { value: "dtf-uv", label: "DTF UV" },
  { value: "dtf-textil", label: "DTF Textil" },
  { value: "corporeos", label: "Corpóreos" },
  { value: "carteleria", label: "Cartelería" },
  { value: "gigantografias", label: "Gigantografía" },
  { value: "impresiones", label: "Impresión Digital" },
  { value: "banners", label: "Banners" },
  { value: "vinilos", label: "Vinilos" },
]

// "dtf-uv" → "DTF UV". Si no está en la lista, devuelve el valor tal cual.
export const nombreCategoria = (valor) => CATEGORIAS.find((c) => c.value === valor)?.label || valor
