import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router'
import { UserProvider } from './context/UserProvider'
import { OrderProvider } from './context/OrderProvider'
import { FavoritosProvider } from './context/FavoritosProvider'

// Los providers envuelven toda la app: así el usuario logueado y el carrito
// están disponibles en cualquier componente, sin pasar props.
// Van adentro de BrowserRouter porque OrderProvider usa useNavigate.
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <StrictMode>
      <UserProvider>
        {/* FavoritosProvider va adentro de UserProvider: necesita saber si hay sesión */}
        <FavoritosProvider>
          <OrderProvider>
            <App />
          </OrderProvider>
        </FavoritosProvider>
      </UserProvider>
    </StrictMode>
  </BrowserRouter>
)
