import { Link } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faHeart } from "@fortawesome/free-regular-svg-icons"
import ProductCard from "../../components/product-card/ProductCard"
import { useFavoritos } from "../../context/useFavoritos"
import { useUser } from "../../context/useUser"
import "./Favoritos.css"

// Página "Favoritos": los productos que el cliente marcó con el corazón.
// Desde acá los puede agregar al carrito o sacar de favoritos (tocando el corazón otra vez).
function Favoritos() {
  const { favoritos } = useFavoritos()
  const { isLogged } = useUser()

  return (
    <section className="favoritos">
      <h1>Mis favoritos</h1>

      {/* Sin sesión: aviso que se guardan solo en este navegador */}
      {!isLogged && favoritos.length > 0 && (
        <p className="favoritos-aviso">
          Tus favoritos se guardan en este navegador.{" "}
          <Link to="/login?redirect=%2Ffavoritos">Iniciá sesión</Link> para tenerlos en todos tus dispositivos.
        </p>
      )}

      {favoritos.length === 0 ? (
        <div className="favoritos-vacio">
          <FontAwesomeIcon icon={faHeart} className="favoritos-vacio-icono" />
          <p>Todavía no tenés favoritos. Tocá el corazón de un producto para guardarlo acá.</p>
          <Link to="/products" className="btn-agregar">
            Ver productos
          </Link>
        </div>
      ) : (
        <div className="container-productosgeneral">
          {favoritos.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}

export default Favoritos
