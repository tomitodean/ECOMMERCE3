// Hook para usar los favoritos en cualquier componente:
// const { favoritos, cantidadFavoritos, esFavorito, toggleFavorito } = useFavoritos()
import { useContext } from "react"
import { FavoritosContext } from "./FavoritosProvider"

const useFavoritos = () => {
  const context = useContext(FavoritosContext)

  if (!context) {
    throw new Error("useFavoritos tiene que usarse dentro de <FavoritosProvider>")
  }

  return context
}

export { useFavoritos }
