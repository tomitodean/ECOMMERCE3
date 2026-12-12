import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faAward, faPenRuler, faStopwatch } from "@fortawesome/free-solid-svg-icons"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import ProductCard from "../../components/product-card/ProductCard"
import { getProducts } from "../../services/product.service"
import videoPrincipal from "../../assets/videos/VIDEO PAGINA PRINCIPAL.mp4"
import videoPrincipal2 from "../../assets/videos/VIDEO PAGINA PRINCIPAL 2.mp4"

function Home() {
  // Todos los productos salen de MongoDB (antes había 3 escritos a mano acá,
  // que no existían en la base: no se podían ver en detalle ni comprar).
  const [destacados, setDestacados] = useState([])
  const [cargando, setCargando] = useState(true)

  // 1. Pedimos los destacados (como máximo 3): GET /api/products?featured=true&limit=3
  // 2. Si no marcaste ninguno como "Destacado" en el admin, mostramos los 3 más nuevos.
  useEffect(() => {
    async function obtenerDestacados() {
      try {
        let data = await getProducts({ featured: true, limit: 3 })
        if (data.length === 0) {
          data = await getProducts({ sort: "-createdAt", limit: 3 })
        }
        setDestacados(data)
      } catch (error) {
        console.error("Error al obtener los destacados:", error)
      } finally {
        setCargando(false)
      }
    }
    obtenerDestacados()
  }, [])

  return (
    <>
      <div className="video-container">
        {/* autoPlay necesita muted: los navegadores no reproducen solos un video con sonido */}
        <video
          className="video-principal"
          aria-label="Video de LD Gráfica"
          controls
          autoPlay
          muted
          loop
          playsInline
        >
          <source src={videoPrincipal} type="video/mp4" />
        </video>
      </div>
      <section className="home">
        <div className="container-home">
          <div className="content-home">
            <h1 className="text-homeh1">
              En <span>LD GRÁFICA</span> transformamos ideas en impacto visual.
            </h1>
            <p className="text-homep">
              Creamos cartelería, impresión y diseño profesional para marcas que
              quieren verse modernas, destacar y dejar huella. Calidad, presencia y
              resultados que realmente se notan.
            </p>
            <div className="button-container">
              <Link to="/products" className="button-comprarahora" style={{ display: "inline-block", textDecoration: "none" }}>Ver productos</Link>
            </div>
          </div>
        </div>
        <div className="video-container2">
          <video
            className="video-principal2"
            aria-label="Video de LD Gráfica"
            controls
            autoPlay
            muted
            loop
            playsInline
          >
            <source src={videoPrincipal2} type="video/mp4" />
          </video>
        </div>
      </section>
      <section className="section-productosdestacados">
        <div className="container-h1productosdestacados">
          <h1 className="h1productosdestacados">Productos destacados</h1>
        </div>
        <div className="container-productosdestacados">
          {cargando && <p style={{ textAlign: "center", width: "100%" }}>Cargando productos...</p>}
          {!cargando && destacados.length === 0 && (
            <p style={{ textAlign: "center", width: "100%" }}>Pronto vas a ver nuestros productos acá.</p>
          )}
          {destacados.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
      <section className="section-cualidades">
        <div className="container-cualidades">
          <div className="content-cualidades">
            <FontAwesomeIcon icon={faStopwatch} className="icono-cualidades" />
            <h1 className="h1cualidades">PRODUCCIÓN RÁPIDA</h1>
            <p className="pcualidades">
              Realizamos tus pedidos con tiempos ágiles y entregas eficientes para
              que tu proyecto no espere.
            </p>
          </div>
          <div className="content-cualidades">
            <FontAwesomeIcon icon={faPenRuler} className="icono-cualidades" />
            <h1 className="h1cualidades">DISEÑO PERSONALIZADO</h1>
            <p className="pcualidades">
              Creamos soluciones visuales únicas adaptadas a tu marca, negocio o
              emprendimiento.
            </p>
          </div>
          <div className="content-cualidades">
            <FontAwesomeIcon icon={faAward} className="icono-cualidades" />
            <h1 className="h1cualidades">CALIDAD PROFESIONAL</h1>
            <p className="pcualidades">
              Trabajamos con materiales de primera calidad y tecnología de impresión
              para lograr resultados que destacan.
            </p>
          </div>
        </div>
      </section>
      <footer className="footer"></footer>
    </>

  )
}

export default Home