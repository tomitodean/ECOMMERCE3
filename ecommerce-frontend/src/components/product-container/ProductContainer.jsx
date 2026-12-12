import { useEffect, useState } from "react"
import ProductCard from "../product-card/ProductCard"
import { buscarProductos } from "../../services/product.service"

// Muestra la grilla de productos. Recibe los filtros (búsqueda, categoría, orden)
// y se los pide al backend, que filtra directo en MongoDB.
// No manda "limit": así el backend devuelve TODOS los productos de una vez.
function ProductContainer({ filtros = {} }) {
    const [products, setProducts] = useState([])
    const [cargando, setCargando] = useState(true)
    // true si el backend no respondió (para no confundirlo con "no hay productos")
    const [errorConexion, setErrorConexion] = useState(false)
    // Al cambiarlo, se vuelve a pedir la lista (botón "Reintentar")
    const [intento, setIntento] = useState(0)

    const { qname = "", category = "", sort = "" } = filtros

    // Cada vez que cambian los filtros, se vuelve a pedir la lista completa
    useEffect(() => {
        let cancelado = false // por si cambian los filtros antes de que llegue la respuesta

        async function obtenerProductos() {
            setCargando(true)
            setErrorConexion(false)
            try {
                const data = await buscarProductos({ qname, category, sort })
                if (cancelado) return
                setProducts(data.products)
            } catch (error) {
                console.error("Error al obtener los productos:", error)
                if (!cancelado) setErrorConexion(true)
            } finally {
                if (!cancelado) setCargando(false)
            }
        }

        obtenerProductos()
        return () => {
            cancelado = true
        }
    }, [qname, category, sort, intento])

    if (cargando && products.length === 0) {
        return <p style={{ textAlign: "center", margin: "3rem 0" }}>Cargando productos...</p>
    }

    if (errorConexion) {
        return (
            <div style={{ textAlign: "center", margin: "3rem 0" }}>
                <p>No pudimos cargar los productos en este momento. Intentá de nuevo en unos minutos.</p>
                <button
                    type="button"
                    className="btn-agregar"
                    style={{ marginTop: "1rem" }}
                    onClick={() => setIntento((n) => n + 1)}
                >
                    Reintentar
                </button>
            </div>
        )
    }

    if (!cargando && products.length === 0) {
        return (
            <p style={{ textAlign: "center", margin: "3rem 0" }}>
                {qname ? `No encontramos productos para "${qname}".` : "Todavía no hay productos cargados."}
            </p>
        )
    }

    return (
        <>
            <div className="container-productosgeneral">
                {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>

        </>
    )
}

export default ProductContainer
