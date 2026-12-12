import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// Importo solo los 2 íconos que uso (antes se cargaba la librería entera de Font Awesome)
import { faPenToSquare, faTrashCan } from "@fortawesome/free-solid-svg-icons";

export default function ProductRow({ product, handleEdit, handleDelete }) {
    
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