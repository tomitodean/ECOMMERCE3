import { useEffect } from "react"
import { useLocation } from "react-router"

// Cuando cambiamos de página, React Router NO sube la pantalla solo:
// si estabas abajo de todo y tocabas "Inicio", aparecías abajo de todo del inicio
// y parecía que el link no funcionaba.
// Este componente no muestra nada: cada vez que cambia la ruta, sube hasta arriba.
function ScrollAlInicio() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default ScrollAlInicio
