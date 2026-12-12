import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronDown } from '@fortawesome/free-solid-svg-icons'
import ProductContainer from '../../components/product-container/ProductContainer'

// Opciones del menú "Ordenar". "valor" es lo que se manda al backend en ?sort=
// (el "-" adelante = de mayor a menor). "Destacados" no manda sort: usa el orden por defecto.
const OPCIONES_ORDEN = [
    { label: "Destacados", valor: "" },
    { label: "Más recientes", valor: "-createdAt" },
    { label: "Menor precio", valor: "price" },
    { label: "Mayor precio", valor: "-price" },
    { label: "Nombre (A-Z)", valor: "name" },
]

// Nombre lindo de cada categoría (en la URL viaja el valor, ej: "dtf-uv")
const NOMBRES_CATEGORIA = {
    "dtf-uv": "DTF UV",
    "dtf-textil": "DTF Textil",
    carteleria: "Cartelería",
    gigantografias: "Gigantografías",
    impresiones: "Impresión Digital",
}

function Products() {
    // Lo que viene en la URL. Ej: /products?qname=vinilo → qname = "vinilo"
    // (el buscador del Header nos manda acá con ese parámetro)
    const [searchParams] = useSearchParams()
    const qname = searchParams.get("qname") || ""
    const category = searchParams.get("category") || ""

    const [orden, setOrden] = useState(OPCIONES_ORDEN[0])

    function elegirOrden(e, opcion) {
        e.preventDefault() // los <a href="#"> no tienen que subir la página
        setOrden(opcion)
    }

    return (
        <>
            <div className="ordenar-container">
                <div className="ordenar-dropdown">
                    <div className="ordenar-box">
                        <span className="ordenar-label">Ordenar:</span>
                        <span className="ordenar-valor">{orden.label}</span>
                        {/* Flecha que gira al desplegar el menú */}
                        <FontAwesomeIcon icon={faChevronDown} className="ordenar-icon" />
                    </div>
                    <ul className="ordenar-menu">
                        {OPCIONES_ORDEN.map((opcion) => (
                            <li key={opcion.label}>
                                <a href="#" onClick={(e) => elegirOrden(e, opcion)}>
                                    {opcion.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {qname && (
                <p style={{ textAlign: "center", margin: "1rem 0" }}>
                    Resultados para: <strong>"{qname}"</strong>
                </p>
            )}

            {category && (
                <p style={{ textAlign: "center", margin: "1rem 0" }}>
                    Categoría: <strong>{NOMBRES_CATEGORIA[category] || category}</strong>
                </p>
            )}

            {/* Los filtros viajan al backend como query params */}
            <ProductContainer filtros={{ qname, category, sort: orden.valor }} />
        </>
    )
}

export default Products
