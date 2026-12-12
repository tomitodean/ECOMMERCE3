import { Navigate } from "react-router"

// Lee el payload del token JWT guardado en localStorage.
// Un token tiene 3 partes separadas por puntos: header.payload.firma
// El payload (la 2da parte) está en Base64: se puede leer sin la clave secreta,
// pero no se puede modificar sin invalidar la firma. Por eso es más confiable
// que leer el rol de "user" en localStorage, que se puede editar desde la consola.
function leerPayloadDelToken() {
  const token = localStorage.getItem("token")
  if (!token) return null

  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const payload = JSON.parse(atob(base64))

    // exp viene en segundos; Date.now() en milisegundos
    if (payload.exp && payload.exp * 1000 < Date.now()) return null

    return payload
  } catch {
    return null // token mal formado
  }
}

// Route guard: decide si se muestra la página o se redirige.
// Uso: <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>
// Ojo: esto es solo una mejora para el usuario. La seguridad real está en el backend
// (verifyToken + requireAdmin): aunque alguien saltee esto, la API le responde 401/403.
function ProtectedRoute({ children, role }) {
  const payload = leerPayloadDelToken()

  // 1. No hay sesión (o venció) → al login
  if (!payload) {
    return <Navigate to="/login" replace />
  }

  // 2. Hay sesión pero no tiene el rol pedido → al inicio
  if (role && payload.role !== role) {
    return <Navigate to="/" replace />
  }

  // 3. Pasó las dos validaciones → mostramos la página
  return children
}

export default ProtectedRoute
