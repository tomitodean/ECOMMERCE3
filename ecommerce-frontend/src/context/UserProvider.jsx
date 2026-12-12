// Vamos a crear nuestro UserProvider para manejar el usuario logueado (login, logout, token).
import { createContext, useEffect, useState } from "react"
import Swal from "sweetalert2"
// Usamos "api" (services/api.js): ya tiene la dirección del backend + "/api"
import api, { mensajeDeError } from "../services/api"

const UserContext = createContext()

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)

  // Al cargar la página, recuperamos la sesión guardada en el navegador (si había una)
  useEffect(() => {
    const tokenGuardado = localStorage.getItem("token")
    const userGuardado = localStorage.getItem("user")

    if (tokenGuardado && userGuardado) {
      setToken(tokenGuardado)
      setUser(JSON.parse(userGuardado))
    }
  }, [])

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
