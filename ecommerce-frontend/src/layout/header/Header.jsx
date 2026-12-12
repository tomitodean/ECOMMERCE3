
import { useState } from "react"
import { Link, NavLink, useNavigate } from "react-router"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faHeart, faMagnifyingGlass, faUser, faRightFromBracket } from "@fortawesome/free-solid-svg-icons"
import CartMenu from "../../components/cart-menu/CartMenu"
import logo from "../../assets/images/logo/logoLDblanco.svg"
import { useUser } from "../../context/useUser"
import "./Header.css"


// Links del desplegable "Productos". Las categorías coinciden con las del admin
// (data/detallesProducto.jsx); los que no son una categoría buscan por nombre.
const CATEGORIAS_MENU = [
  // Sin filtros: el catálogo muestra TODOS los productos
  { label: "Ver todos", to: "/products" },
  { label: "DTF UV", to: "/products?category=dtf-uv" },
  { label: "DTF Textil", to: "/products?category=dtf-textil" },
  { label: "Corpóreos", to: "/products?qname=corp" },
  { label: "Cartelería", to: "/products?category=carteleria" },
  { label: "Gigantografía", to: "/products?category=gigantografias" },
  { label: "Impresión Digital", to: "/products?category=impresiones" },
  { label: "Banners", to: "/products?qname=banner" },
  { label: "Vinilos", to: "/products?qname=vinilo" },
]

function Header() {

  const { user, isLogged, isAdmin, logout } = useUser()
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

  return (
    <header>
      {/* NAVBAR */}
      <nav className="navbar">
        {/* LOGO */}
        <Link to="/" className="logo">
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
          <a href="#" className="icon-circle" aria-label="Favoritos">
            <FontAwesomeIcon icon={faHeart} />
          </a>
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
          <NavLink to="/" className="nav-link">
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