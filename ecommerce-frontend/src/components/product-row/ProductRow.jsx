import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// Importo solo los 2 íconos que uso (antes se cargaba la librería entera de Font Awesome)
import { faPenToSquare, faTrashCan, faStar as faStarLlena } from "@fortawesome/free-solid-svg-icons";
import { faStar as faStarVacia } from "@fortawesome/free-regular-svg-icons";

export default function ProductRow({ product, handleEdit, handleDelete, handleDestacado, handleEtiqueta }) {
    
    return (
        <tr>
            <td>
                <img src={product.imagen} alt={product.nombre} />
            </td>
            <td>{product.nombre}</td>
            <td className="celda-descripcion">
                <div className="texto-descripcion">{product.descripcion}</div>
            </td>
            <td>{product.stock}</td>
            <td>
                {/* AtCreated = createdAt de MongoDB (lo traduce product.service) */}
                {product.AtCreated
                    ? new Date(product.AtCreated).toLocaleDateString("es-AR")
                    : "—"}
            </td>
            <td>${Number(product.precio).toLocaleString("es-AR")}</td>
            {/* DESTACADO: interruptor para que aparezca (o no) en "Productos destacados" del inicio */}
            <td>
                <button
                    type="button"
                    role="switch"
                    aria-checked={product.destacado}
                    aria-label={`${product.destacado ? "Quitar" : "Marcar"} ${product.nombre} como destacado`}
                    title={product.destacado ? "Destacado en el inicio (tocá para quitarlo)" : "Tocá para destacarlo en el inicio"}
                    className={product.destacado ? "switch-destacado switch-destacado-activo" : "switch-destacado"}
                    onClick={() => handleDestacado(product)}
                >
                    <FontAwesomeIcon icon={product.destacado ? faStarLlena : faStarVacia} />
                    <span>{product.destacado ? "Sí" : "No"}</span>
                </button>
            </td>
            {/* ETIQUETA de la tarjeta: Promoción (con % de descuento), Más vendido o Nuevo */}
            <td>
                <div className="celda-etiqueta">
                    <select
                        className="select-etiqueta"
                        aria-label={`Etiqueta de ${product.nombre}`}
                        value={product.etiquetaAdmin}
                        onChange={(e) => handleEtiqueta(product, e.target.value)}
                    >
                        <option value="">Sin etiqueta</option>
                        <option value="promocion">Promoción</option>
                        <option value="mas-vendido">Más vendido</option>
                        <option value="nuevo">Nuevo</option>
                    </select>
                    {/* En promoción muestro el precio de promoción; al tocarlo se puede cambiar */}
                    {product.etiquetaAdmin === "promocion" && (
                        <button
                            type="button"
                            className="btn-descuento"
                            title="Cambiar el precio de promoción"
                            onClick={() => handleEtiqueta(product, "promocion")}
                        >
                            ${Number(product.precioPromocionAdmin).toLocaleString("es-AR")}
                        </button>
                    )}
                </div>
            </td>
            <td className="acciones">
                <button className="btn-edit" onClick={() => handleEdit(product.id)}>
                    <FontAwesomeIcon icon={faPenToSquare} />
                </button>
                <button className="btn-delete" onClick={() => handleDelete(product.id)}>
                    <FontAwesomeIcon icon={faTrashCan} />
                </button>
            </td>
        </tr>
    );
}