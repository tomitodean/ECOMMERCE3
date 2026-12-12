import { Link } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faHeart as faHeartLleno } from "@fortawesome/free-solid-svg-icons"
import { faHeart as faHeartVacio } from "@fortawesome/free-regular-svg-icons"
import { useCart } from "../../context/CartContext"
import { useFavoritos } from "../../context/useFavoritos"
import "./ProductCard.css"

// Etiquetas que puede llevar una tarjeta (se elige con product.etiqueta)
const ETIQUETAS = {
  "mas-vendido": "Más vendido",
  "descuento": "Con descuento",
  "destacado": "Destacado",
}

// linkDetalle es opcional: si no se pasa, "Más detalles" lleva a /products/:id
function ProductCard({ product, linkDetalle }) {
  const { agregarAlCarrito } = useCart()
  const { esFavorito, toggleFavorito } = useFavoritos()
  const favorito = esFavorito(product.id)

  const etiqueta = ETIQUETAS[product.etiqueta]

  // Si el producto tiene descuento (en %), se calcula el precio final
  const precio = Number(product.precio)
  const descuento = Number(product.descuento) || 0
  const precioFinal = Math.round(precio - (precio * descuento) / 100)

  // Si el producto tiene stock 0 no se puede agregar al carrito
  const sinStock = product.stock !== undefined && Number(product.stock) <= 0

  return (
    <div className="card-producto">
      {etiqueta && (
        <span className={`etiqueta-producto etiqueta-${product.etiqueta}`}>
          {etiqueta}
        </span>
      )}
      {/* CORAZÓN: agrega o quita de favoritos */}
      <button
        type="button"
        className={favorito ? "card-favorito card-favorito-activo" : "card-favorito"}
        aria-pressed={favorito}
        aria-label={favorito ? `Quitar ${product.nombre} de favoritos` : `Agregar ${product.nombre} a favoritos`}
        title={favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
        onClick={() => toggleFavorito(product)}
      >
        <FontAwesomeIcon icon={favorito ? faHeartLleno : faHeartVacio} />
      </button>
      <div className="card-image">
        <img
          className="img-producto"
          src={product.imagen}
          alt={product.nombre}
        />
      </div>
      <div className="card-content">
        <h3 className="h3card">{product.nombre}</h3>
        <p className="descripcioncard">{product.descripcion}</p>
        <div className="card-footer">
          <div className="container-precio">
            {descuento > 0 && (
              <p className="precio-anterior">
                <span className="precio-tachado">
                  ${precio.toLocaleString("es-AR")}
                </span>
                <span className="porcentaje-descuento">-{descuento}%</span>
              </p>
            )}
            <p className="precio">${precioFinal.toLocaleString("es-AR")}</p>
            {product.detallePrecio && (
              <p className="descripcion-precio">{product.detallePrecio}</p>
            )}
          </div>
          <div className="container-btn">
            <button
              type="button"
              className="btn-agregar"
              // Sin stock no se puede agregar (el backend igual lo controla al pagar)
              disabled={sinStock}
              style={sinStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
              onClick={() =>
                agregarAlCarrito({
                  id: product.id,
                  nombre: product.nombre,
                  imagen: product.imagen,
                  precio: precioFinal,
                })
              }
            >
              {sinStock ? "Sin stock" : "Agregar"}
            </button>
            <Link
              to={linkDetalle || `/products/${product.id}`}
              className="btn-detalles"
            >
              Más detalles
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductCard
