
import { useState } from "react"
import { Link, NavLink, useNavigate } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faHeart, faMagnifyingGlass, faUser, faRightFromBracket } from "@fortawesome/free-solid-svg-icons"
import CartMenu from "../../components/cart-menu/CartMenu"
import logo from "../../assets/images/logo/logoLDblanco.svg"
import { useUser } from "../../context/useUser"
import { useFavoritos } from "../../context/useFavoritos"
import { CATEGORIAS } from "../../data/categorias"
import "./Header.css"


// Links del desplegable "Productos": "Ver todos" + una opción por categoría.
// Las categorías salen de data/categorias.js (la misma lista que usa el admin).
const CATEGORIAS_MENU = [
  // Sin filtros: el catálogo muestra TODOS los productos
  { label: "Ver todos", to: "/products" },
  ...CATEGORIAS.map((c) => ({ label: c.label, to: `/products?category=${c.value}` })),
]

function Header() {

  const { user, isLogged, isAdmin, logout } = useUser()
  const { cantidadFavoritos } = useFavoritos()
  const navigate = useNavigate()

  // Lo que la persona escribe en el buscador
  const [busqueda, setBusqueda] = useState("")

  // Al buscar, vamos a /products?qname=lo-que-escribió
  // y esa página le pide al backend GET /api/products?qname=...
  function buscar(e) {
    e.preventDefault() // que el formulario no recargue la página
    const texto = busqueda.trim()
    navigate(texto ? `/products?qname=${encodeURIComponent(texto)}` : "/products")
  }

  // Si ya estás en el inicio, el link no cambia de página (y ScrollAlInicio no se entera):
  // por eso al tocar el logo o "Inicio" también subimos la pantalla, con animación suave.
  const subirArriba = () => window.scrollTo({ top: 0, behavior: "smooth" })

  return (
    <header>
      {/* NAVBAR */}
      <nav className="navbar">
        {/* LOGO */}
        <Link to="/" className="logo" onClick={subirArriba}>
          {/* TU LOGO */}
          <img src={logo} alt="LD Gráfica" />
        </Link>
        {/* BUSCADOR: es un form para que funcione con Enter y con el botón */}
        <form className="search-box" onSubmit={buscar} role="search">
          <input
            type="search"
            placeholder="Buscar: DTF UV, vinilo, lona..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar productos"
          />
          <button type="submit" aria-label="Buscar">
            {/* ICONO BUSCADOR */}
            <FontAwesomeIcon icon={faMagnifyingGlass} />
          </button>
        </form>
        <div className="icons">
          <div className="account">
            <Link to="/login" className="icon-circle" aria-label="Usuario">
              {/* ICONO USUARIO */}
              <FontAwesomeIcon icon={faUser} />
            </Link>
            {isLogged ? (
              <>
                <p>Hola, {user.name}</p>
                {/* BOTÓN SALIR: solo el ícono (el texto aparece al dejar el mouse encima) */}
                <button type="button" onClick={logout} className="btn-logout" aria-label="Cerrar sesión" title="Cerrar sesión">
                  <FontAwesomeIcon icon={faRightFromBracket} />
                </button>
              </>
            ) : (
              // Sin sesión: botón para ir al login
              <p>
                <Link to="/login" style={{ color: "inherit", textDecoration: "none" }}>
                  Ingresá
                </Link>
              </p>
            )}
          </div>
          {/* FAVORITOS: lleva a la página de favoritos y muestra cuántos hay (como el carrito) */}
          <Link
            to="/favoritos"
            className="icon-circle"
            aria-label={`Favoritos: ${cantidadFavoritos} ${cantidadFavoritos === 1 ? "producto" : "productos"}`}
          >
            <FontAwesomeIcon icon={faHeart} />
            {cantidadFavoritos > 0 && <span className="cart-number">{cantidadFavoritos}</span>}
          </Link>
          {/* CARRITO: ícono + menú desplegable */}
          <CartMenu />
        </div>
        <label htmlFor="menu-toggle" className="hamburger">
          {" "}
          ☰
        </label>
      </nav>
      {/* CHECKBOX */}
      <input type="checkbox" id="menu-toggle" />
      {/* MENU */}
      <ul className="nav-menu">
        <li>
          <NavLink to="/" className="nav-link" onClick={subirArriba}>
            Inicio
          </NavLink>
        </li>
        <li className="mobile-dropdown">
          <input type="checkbox" id="productos-toggle" />
          <div className="dropdown-header">
            <NavLink to="/products" className="dropdown-link">
              Productos
            </NavLink>
            <label htmlFor="productos-toggle" className="dropdown-label">
              ▾
            </label>
          </div>
          <ul className="dropdown">
            {/* Cada link filtra el catálogo: ?category= (categoría) o ?qname= (búsqueda por nombre) */}
            {CATEGORIAS_MENU.map((item) => (
              <li key={item.label}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </li>
        <li>
          <NavLink to="/contact" className="nav-link">
            Contacto
          </NavLink>
        </li>
        <li>
          <NavLink to="/about" className="nav-link">
            Sobre LD GRÁFICA
          </NavLink>
        </li>
        {/* Con sesión iniciada: sus pedidos */}
        {isLogged && (
          <li>
            <NavLink to="/mis-pedidos" className="nav-link">
              Mis pedidos
            </NavLink>
          </li>
        )}
        {/* Solo para admins: links al panel */}
        {isAdmin && (
          <>
            <li>
              <NavLink to="/admin/productos" className="nav-link">
                Admin Productos
              </NavLink>
            </li>
            <li>
              <NavLink to="/admin/usuarios" className="nav-link">
                Admin Usuarios
              </NavLink>
            </li>
          </>
        )}
      </ul>
    </header>

  )
}

export default Header