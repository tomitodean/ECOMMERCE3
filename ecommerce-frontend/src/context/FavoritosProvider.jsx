import { createContext, useEffect, useRef, useState } from "react"
import { useUser } from "./useUser"
import { getFavoritos, agregarFavorito, quitarFavorito, sumarFavoritos } from "../services/favoritos.service"

// FavoritosProvider maneja los productos favoritos (el corazón).
// Uso: const { favoritos, esFavorito, toggleFavorito, cantidadFavoritos } = useFavoritos()
//
// - Con sesión iniciada: se guardan en MongoDB (en el usuario), así los ve en cualquier
//   compu o celular.
// - Sin sesión: se guardan en el navegador. Cuando inicia sesión, se suman a su cuenta.

const FavoritosContext = createContext()

const CLAVE_GUARDADO = "ld-grafica-favoritos"

function leerGuardados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_GUARDADO))
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

function guardar(lista) {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(lista))
  } catch {
    // Si el navegador no deja guardar, los favoritos funcionan igual mientras la página esté abierta
  }
}

// Del producto guardo solo lo que necesita la tarjeta (no todo el objeto)
const resumen = (p) => ({
  id: p.id,
  nombre: p.nombre,
  imagen: p.imagen,
  precio: p.precio,
  descripcion: p.descripcion,
  categoria: p.categoria,
  stock: p.stock,
})

const FavoritosProvider = ({ children }) => {
  const { isLogged } = useUser()
  const [favoritos, setFavoritos] = useState(leerGuardados)

  // Para saber si cambió la sesión (entró o salió)
  const estabaLogueado = useRef(isLogged)

  // Cuando cambia la sesión:
  //  - inicia sesión → subo los favoritos del navegador a su cuenta y traigo los de la cuenta
  //  - cierra sesión → la lista queda vacía (los de la cuenta no se muestran a otro)
  useEffect(() => {
    let cancelado = false

    async function sincronizar() {
      if (isLogged) {
        try {
          const delNavegador = leerGuardados().map((p) => p.id)
          const deLaCuenta = delNavegador.length > 0 ? await sumarFavoritos(delNavegador) : await getFavoritos()
          if (cancelado) return
          setFavoritos(deLaCuenta)
          guardar([]) // ya quedaron en la cuenta
        } catch (error) {
          console.error("No se pudieron cargar los favoritos:", error)
        }
      } else if (estabaLogueado.current) {
        setFavoritos([])
        guardar([])
      }
      estabaLogueado.current = isLogged
    }

    sincronizar()
    return () => {
      cancelado = true
    }
  }, [isLogged])

  const esFavorito = (id) => favoritos.some((p) => p.id === id)

  // Agrega o quita. Primero cambio la pantalla (así el corazón responde al instante)
  // y después aviso al backend. Si el backend falla, vuelvo para atrás.
  async function toggleFavorito(producto) {
    const yaEsta = esFavorito(producto.id)
    const anterior = favoritos
    const nueva = yaEsta ? favoritos.filter((p) => p.id !== producto.id) : [...favoritos, resumen(producto)]
    setFavoritos(nueva)

    if (!isLogged) {
      guardar(nueva)
      return
    }

    try {
      setFavoritos(yaEsta ? await quitarFavorito(producto.id) : await agregarFavorito(producto.id))
    } catch (error) {
      console.error("No se pudo actualizar el favorito:", error)
      setFavoritos(anterior)
    }
  }

  return (
    <FavoritosContext.Provider
      value={{
        favoritos,
        cantidadFavoritos: favoritos.length,
        esFavorito,
        toggleFavorito,
      }}
    >
      {children}
    </FavoritosContext.Provider>
  )
}

export { FavoritosProvider, FavoritosContext }
