// Hook para usar el usuario en cualquier componente:
// const { user, isLogged, isAdmin, login, logout } = useUser()
import { useContext } from "react"
import { UserContext } from "./UserProvider"

const useUser = () => {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error("useUser tiene que usarse dentro de <UserProvider>")
  }

  return context
}

export { useUser }
