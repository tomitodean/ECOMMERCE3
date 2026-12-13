// Vamos a crear nuestro UserProvider para manejar el usuario logueado (login, logout, token).
import { createContext, useCallback, useEffect, useState } from "react"
import Swal from "sweetalert2"
// Usamos "api" (services/api.js): ya tiene la dirección del backend + "/api"
import api, { mensajeDeError } from "../services/api"

const UserContext = createContext()

// ¿El token ya venció? El token (JWT) tiene 3 partes separadas por puntos.
// La del medio es el "payload" en base64 y trae "exp": la fecha de vencimiento en segundos.
// Leerlo no necesita la clave secreta (eso solo hace falta para verificar que sea auténtico,
// y eso lo hace el backend). Acá solo lo usamos para no mostrar una sesión que ya no sirve.
function tokenVencido(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const { exp } = JSON.parse(atob(base64))
    return Boolean(exp) && exp * 1000 <= Date.now()
  } catch {
    return true // si no se puede leer, lo tratamos como vencido
  }
}

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)

  // Al cargar la página, recuperamos la sesión guardada en el navegador (si había una)
  useEffect(() => {
    const tokenGuardado = localStorage.getItem("token")
    const userGuardado = localStorage.getItem("user")

    if (tokenGuardado && userGuardado) {
      // Si la sesión guardada ya venció, la borramos en vez de mostrar "Hola, ..."
      // (antes quedaba "logueado" en pantalla pero el backend rechazaba todo: por eso
      // el corazón de favoritos no guardaba).
      if (tokenVencido(tokenGuardado)) {
        localStorage.removeItem("token")
        localStorage.removeItem("user")
        return
      }
      setToken(tokenGuardado)
      setUser(JSON.parse(userGuardado))
    }
  }, [])

  // Si la sesión vence mientras la página está abierta, api.js avisa con el evento
  // "sesion-vencida" (el backend contestó 401). Cerramos la sesión y le avisamos al cliente.
  const sesionVencida = useCallback(() => {
    // Si ya no hay token, ya lo resolvimos (evita mostrar el cartel dos veces
    // cuando fallan varios pedidos a la vez)
    if (!localStorage.getItem("token")) return

    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setToken(null)
    setUser(null)

    Swal.fire({
      icon: "warning",
      title: "Tu sesión venció",
      text: "Por seguridad, la sesión dura 24 horas. Iniciá sesión de nuevo para seguir.",
      confirmButtonText: "Entendido",
    })
  }, [])

  useEffect(() => {
    window.addEventListener("sesion-vencida", sesionVencida)
    // Al desmontar, sacamos el "oyente" para no dejarlo repetido
    return () => window.removeEventListener("sesion-vencida", sesionVencida)
  }, [sesionVencida])

  // Envía email y contraseña al backend. Devuelve el usuario si salió bien, o null si falló.
  const login = async (data) => {
    try {
      // POST /api/users/login
      const response = await api.post("/users/login", data)

      localStorage.setItem("token", response.data.token)
      localStorage.setItem("user", JSON.stringify(response.data.user))

      setToken(response.data.token)
      setUser(response.data.user)

      Swal.fire({
        icon: "success",
        title: "¡Bienvenido!",
        text: `Hola ${response.data.user.name}, iniciaste sesión correctamente.`,
        timer: 1800,
        showConfirmButton: false,
      })

      return response.data.user
    } catch (error) {
      // Mensaje pensado para el cliente (ej: "Credenciales inválidas").
      // El detalle técnico queda en la consola (F12).
      Swal.fire({
        icon: "error",
        title: "No pudimos iniciar sesión",
        text: mensajeDeError(error, "Revisá tu email y contraseña."),
      })
      return null
    }
  }

  // Cierra la sesión: borra todo lo guardado
  const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setToken(null)
    setUser(null)

    Swal.fire({
      icon: "info",
      title: "Sesión cerrada",
      timer: 1500,
      showConfirmButton: false,
    })
  }

  const isLogged = Boolean(user && token)
  const isAdmin = Boolean(user && (user.role === "admin" || user.role === "superadmin"))

  // Nuestro provider nos retornará el context con los estados y funciones que maneja el Provider
  return (
    <UserContext.Provider
      value={{
        user,
        token,
        isLogged,
        isAdmin,
        login,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

export { UserProvider, UserContext }
