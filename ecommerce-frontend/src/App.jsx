
import './App.css'
import Home from './pages/home/Home'
import About from './pages/about/About'
import Contact from './pages/contact/Contact'
import Header from './layout/header/Header'
import Footer from './layout/footer/Footer'
import Admin from './pages/admin/Admin'
import AdminProductos from './pages/admin/AdminProductos'
import AdminUsers from './pages/admin/AdminUsers'
import ProductDetail from './pages/product-detail/ProductDetail'
import Register from './pages/auth/Register'
import Login from './pages/auth/Login'
import PublicLayout from './layout/public/PublicLayout'
import AdminLayout from './layout/admin/AdminLayout'
import ProtectedRoute from './components/ProtectedRoute'
import ScrollAlInicio from './components/ScrollAlInicio'
import PaymentResult from './pages/payment/PaymentResult'
import MisPedidos from './pages/mis-pedidos/MisPedidos'
import Favoritos from './pages/favoritos/Favoritos'
import './pages/products/Products.css'

import { Route, Routes } from 'react-router'
import Products from './pages/products/Products'


function App() {
  // UserProvider y OrderProvider ahora envuelven la app en main.jsx
  return (
    <>
      {/* Al cambiar de página, sube la pantalla hasta arriba */}
      <ScrollAlInicio />
      <Routes>
        {/* PÁGINAS DE LA TIENDA: se muestran con el Header */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          {/* La ruta más específica (/products/:id) va antes que la general */}
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/products" element={<Products/>} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/pages/productodetail.html" element={<Header />} />
          <Route path="/pages/productodetail.html" element={<Footer />} />

          {/* Favoritos: funciona con o sin sesión (sin sesión se guardan en el navegador) */}
          <Route path="/favoritos" element={<Favoritos />} />

          {/* Pedidos del cliente: hay que estar logueado (cualquier rol) */}
          <Route
            path="/mis-pedidos"
            element={
              <ProtectedRoute>
                <MisPedidos />
              </ProtectedRoute>
            }
          />

          {/* Páginas a las que vuelve MercadoPago después del pago */}
          <Route path="/payment/success" element={<PaymentResult estado="success" />} />
          <Route path="/payment/failure" element={<PaymentResult estado="failure" />} />
          <Route path="/payment/pending" element={<PaymentResult estado="pending" />} />
          {/* Las mismas páginas con el id del pedido al final (así vuelve MercadoPago ahora) */}
          <Route path="/payment/success/:orderId" element={<PaymentResult estado="success" />} />
          <Route path="/payment/failure/:orderId" element={<PaymentResult estado="failure" />} />
          <Route path="/payment/pending/:orderId" element={<PaymentResult estado="pending" />} />
        </Route>

        {/* PÁGINAS DEL ADMIN: protegidas con ProtectedRoute.
            Como envuelve al layout, protege a TODAS las rutas hijas
            (/admin, /admin/productos y /admin/usuarios) de una sola vez. */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Admin />} />
          <Route path="productos" element={<AdminProductos />} />
          <Route path="usuarios" element={<AdminUsers />} />
        </Route>
      </Routes>
      <Footer />
    </>
  )
}

export default App
