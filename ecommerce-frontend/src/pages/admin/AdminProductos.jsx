import { useForm } from "react-hook-form";
import "./AdminProductos.css"
import Swal from "sweetalert2";
import {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    medidasATexto,
} from "../../services/product.service";
import { getDetallesProducto } from "../../data/detallesProducto.jsx";
import { CATEGORIAS } from "../../data/categorias";
import { useEffect, useState } from "react";
import ProductRow from "../../components/product-row/ProductRow";


// Antes el admin usaba mockapi y la tienda nuestro backend, por eso los productos
// que cargabas acá no aparecían en la tienda. Ahora los dos usan product.service (backend + MongoDB).

// Las categorías de la tienda salen de data/categorias.js (la misma lista del menú).
// Si además creaste otras en /api/categories, se agregan al final del select.
const CATEGORIAS_POR_DEFECTO = CATEGORIAS;

// Saca el mensaje de error que manda el backend (ej: "Token inválido o vencido")
function mensajeDeError(error, porDefecto) {
    if (!error.response) return "No se pudo conectar con el servidor. ¿Está encendido el backend?";
    if (error.response.status === 401) return "Tu sesión venció. Volvé a iniciar sesión.";
    if (error.response.status === 403) return "Solo un administrador puede hacer esto.";
    return error.response.data?.message || porDefecto;
}

function AdminProductos() {
    // React Hook Form maneja su propio estado, por eso se le pide
    // al compilador de React que no optimice este componente.
    // Sin esto, después de agregar o cancelar, el formulario de edición
    // aparecía vacío y no dejaba editar.
    "use no memo"

    const [products, setProducts] = useState([]);

    // Id del producto que se está editando (null = se está cargando uno nuevo)
    const [editingProductId, setEditingProductId] = useState(null);

    // Indica si el formulario está desplegado
    const [formAbierto, setFormAbierto] = useState(false);

    // Sección opcional "Página del producto": cerrada por defecto.
    // Se abre sola al editar un producto que ya tiene textos o medidas propias.
    const [opcionalAbierto, setOpcionalAbierto] = useState(false);

    // Opciones del select de categorías
    const [categorias, setCategorias] = useState(CATEGORIAS_POR_DEFECTO);

    async function obtenerProductos() {
        try {
            const data = await getProducts();
            setProducts(data);
        } catch (error) {
            console.error("Error al obtener los productos:", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeDeError(error, "No se pudieron cargar los productos."),
            });
        }
    }

    async function obtenerCategorias() {
        try {
            const data = await getCategories();
            // Solo sumo las que NO están ya en la lista (comparo por valor y por nombre)
            const yaEstan = (nombre) =>
                CATEGORIAS.some((c) => c.value === nombre || c.label.toLowerCase() === nombre.toLowerCase());
            const extra = data
                .filter((c) => !yaEstan(c.name))
                .map((c) => ({ value: c.name, label: c.name }));
            if (extra.length > 0) setCategorias([...CATEGORIAS, ...extra]);
        } catch (error) {
            // Si falla, quedan las categorías por defecto
            console.error("Error al obtener las categorías:", error);
        }
    }

    useEffect(() => {
        obtenerProductos();
        obtenerCategorias();
    }, []);

    const { register, handleSubmit, setValue, reset, watch } = useForm();
    // Para mostrar el campo "Descuento (%)" solo cuando la etiqueta es "Promoción"
    const etiquetaElegida = watch("etiqueta");

    // Textos de ejemplo según la categoría elegida (se muestran en gris en los campos vacíos)
    const ejemplo = getDetallesProducto(watch("categoria"));

    // Cierra el formulario, lo vacía y sale del modo edición
    function cerrarFormulario() {
        setFormAbierto(false);
        setEditingProductId(null);
        setOpcionalAbierto(false);
        reset();
    }

    async function envioformulario(data) {
        // Un producto nuevo necesita imagen: un archivo o una URL
        const tieneArchivo = data.imagenArchivo?.length > 0;
        if (!editingProductId && !tieneArchivo && !data.imagen) {
            Swal.fire({
                icon: "warning",
                title: "Falta la imagen",
                text: "Subí una foto o pegá la URL de una imagen.",
            });
            return;
        }

        // En promoción, el precio de promoción tiene que ser menor al precio normal
        // (si no, la tienda no lo mostraría como oferta)
        if (data.etiqueta === "promocion" && !(data.precioPromocion > 0 && data.precioPromocion < data.precio)) {
            Swal.fire({
                icon: "warning",
                title: "Revisá el precio de promoción",
                text: "Tiene que ser menor al precio. Ej: precio 20000 → promoción 15000.",
            });
            return;
        }

        try {
            if (editingProductId) {
                // Editar producto existente -> PUT /api/products/:id
                const actualizado = await updateProduct(editingProductId, data);

                // Reemplaza en la tabla el producto viejo por el actualizado
                setProducts((prevProducts) =>
                    prevProducts.map((product) =>
                        product.id === editingProductId ? actualizado : product
                    )
                );

                Swal.fire({
                    icon: "success",
                    title: "Éxito",
                    text: "Producto actualizado correctamente.",
                });
            } else {
                // Agregar nuevo producto -> POST /api/products
                const nuevo = await createProduct(data);

                // Agrega el producto nuevo al principio de la tabla
                setProducts((prevProducts) => [nuevo, ...prevProducts]);

                Swal.fire({
                    icon: "success",
                    title: "Éxito",
                    text: "Producto agregado correctamente.",
                });
            }

            cerrarFormulario();

        } catch (error) {
            console.error("Error al enviar el formulario:", error);

            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeDeError(error, "Error al guardar el producto. Por favor, intentalo nuevamente."),
            });
        }
    }

    async function handleDelete(id) {
        const result = await Swal.fire({
            title: "¿Estás seguro?",
            text: "¡No podrás revertir esto!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteProduct(id);
            setProducts((prevProducts) =>
                prevProducts.filter((product) => product.id !== id)
            );

            Swal.fire({
                icon: "success",
                title: "Eliminado",
                text: "Producto eliminado correctamente.",
            });
        } catch (error) {
            console.error("Error al eliminar el producto:", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeDeError(error, "No se pudo eliminar el producto."),
            });
        }
    }

    // DESTACADO: marca o desmarca un producto como destacado directo desde la tabla,
    // sin abrir el formulario. Primero cambia la pantalla (responde al instante) y
    // después lo guarda en el backend. Si falla, vuelve como estaba.
    // ETIQUETA: cambia la etiqueta de la tarjeta directo desde la tabla.
    // Si elige "Promoción", le pregunto el precio de promoción
    // (ej: el producto sale $20.000 y en promoción $15.000). Tiene que ser menor al precio.
    async function handleEtiqueta(product, etiqueta) {
        let precioPromocion = product.precioPromocionAdmin;

        if (etiqueta === "promocion") {
            const precio = Number(product.precio);
            const { value, isConfirmed } = await Swal.fire({
                title: "Precio de promoción",
                html: `"${product.nombre}" sale <b>$${precio.toLocaleString("es-AR")}</b>.<br>¿A cuánto lo dejás en promoción?`,
                input: "number",
                inputValue: product.precioPromocionAdmin || "",
                inputPlaceholder: `Ej: ${Math.round(precio * 0.75)}`,
                inputAttributes: { min: 1, step: 1 },
                showCancelButton: true,
                confirmButtonText: "Guardar",
                cancelButtonText: "Cancelar",
                inputValidator: (v) =>
                    Number(v) > 0 && Number(v) < precio
                        ? undefined
                        : `Tiene que ser menor a $${precio.toLocaleString("es-AR")}`,
            });
            // Si cancela, no cambio nada (el select vuelve solo a lo que tenía)
            if (!isConfirmed) return;
            precioPromocion = Number(value);
        }

        try {
            // Mando solo la etiqueta y el precio de promoción: el resto del producto queda igual
            const actualizado = await updateProduct(product.id, { etiqueta, precioPromocion });
            setProducts((prev) => prev.map((p) => (p.id === product.id ? actualizado : p)));
            Swal.fire({
                toast: true,
                position: "bottom-end",
                icon: "success",
                title: etiqueta
                    ? `Etiqueta guardada en "${product.nombre}"`
                    : `"${product.nombre}" quedó sin etiqueta`,
                showConfirmButton: false,
                timer: 1800,
            });
        } catch (error) {
            console.error("Error al cambiar la etiqueta:", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeDeError(error, "No se pudo cambiar la etiqueta."),
            });
        }
    }

    async function handleDestacado(product) {
        const nuevoValor = !product.destacado;
        const cambiar = (valor) =>
            setProducts((prev) =>
                prev.map((p) => (p.id === product.id ? { ...p, destacado: valor } : p))
            );

        cambiar(nuevoValor);
        try {
            // Solo mando "destacado": el backend cambia ese campo y deja el resto igual
            await updateProduct(product.id, { destacado: nuevoValor });
            Swal.fire({
                toast: true,
                position: "bottom-end",
                icon: "success",
                title: nuevoValor
                    ? `"${product.nombre}" ahora es destacado`
                    : `"${product.nombre}" ya no es destacado`,
                showConfirmButton: false,
                timer: 1800,
            });
        } catch (error) {
            console.error("Error al cambiar destacado:", error);
            cambiar(product.destacado);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeDeError(error, "No se pudo cambiar el destacado."),
            });
        }
    }

    function handleEdit(id) {
        const productToEdit = products.find((product) => product.id === id);
        if (productToEdit) {
            setValue("nombre", productToEdit.nombre);
            setValue("imagen", productToEdit.imagen);
            setValue("descripcion", productToEdit.descripcion);
            setValue("precio", productToEdit.precio);
            setValue("categoria", productToEdit.categoria);
            setValue("stock", productToEdit.stock);
            setValue("destacado", productToEdit.destacado);
            setValue("etiqueta", productToEdit.etiquetaAdmin);
            setValue("precioPromocion", productToEdit.precioPromocionAdmin || "");
            // Textos de la página del producto (vacíos = se usan los de la categoría)
            setValue("subtitulo", productToEdit.subtitulo || "");
            setValue("detallePrecio", productToEdit.detallePrecio || "");
            setValue("tituloMedidas", productToEdit.tituloMedidas || "");
            setValue("medidasTexto", medidasATexto(productToEdit.medidas));
            setValue("aviso", productToEdit.aviso || "");
            setValue("precioPorM2", productToEdit.precioPorM2 || "");
            setOpcionalAbierto(Boolean(
                productToEdit.subtitulo || productToEdit.detallePrecio || productToEdit.tituloMedidas ||
                productToEdit.medidas?.length || productToEdit.aviso || productToEdit.precioPorM2
            ));
            setValue("imagenArchivo", null);
            setEditingProductId(id);

            // Despliega el formulario con los datos cargados
            setFormAbierto(true);

        } else {
            console.error("Producto no encontrado para editar.");
        }
    }

    // Números de las tarjetas: se recalculan solos cada vez que cambia "products"
    const STOCK_BAJO = 5;

    const totalProductos = products.length;
    const productosActivos = products.filter((product) => product.stock > 0).length;
    const totalCategorias = new Set(products.map((product) => product.categoria).filter(Boolean)).size;
    const stockBajo = products.filter((product) => product.stock <= STOCK_BAJO).length;

    return (
        <>
            <meta charSet="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Administrador de Productos</title>
            <link rel="stylesheet" href="/css/admin.css" />
            <link
                rel="icon"
                type="image/x-icon"
                href="/assets/images/iconos/LOGO ICON.svg"
            />
            {/* CONTENIDO */}
            <main className="content">
                {/* HEADER */}
                {/* Control para abrir/cerrar el formulario */}
                <input
                    type="checkbox"
                    id="toggle-product-form"
                    className="form-toggle"
                    checked={formAbierto}
                    onChange={(e) => {
                        if (e.target.checked) {
                            setFormAbierto(true);
                        } else {
                            cerrarFormulario();
                        }
                    }}
                />
                <div className="header-panel">
                    <div className="header-info">
                        <h1>Administrador de productos</h1>
                    </div>
                    <label htmlFor="toggle-product-form" className="btn-add">
                        <span className="text-open">+ Agregar producto</span>
                        <span className="text-close">− Cerrar formulario</span>
                    </label>
                </div>
                {/* FORMULARIO DESPLEGABLE */}
                <form className="product-form" onSubmit={handleSubmit(envioformulario)}>
                    <div className="product-form-header">
                        <div>
                            <h2>{editingProductId ? "Editar producto" : "Agregar producto"}</h2>
                            <p>Completá la información del producto.</p>
                        </div>
                        <label htmlFor="toggle-product-form" className="btn-close-form">
                            ×
                        </label>
                    </div>
                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="nombre">Nombre</label>
                            <input
                                type="text"
                                id="nombre"
                                name="nombre"
                                {...register("nombre",)}
                                placeholder="Ejemplo: Cartel luminoso"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="imagenArchivo">Foto (se sube a Cloudinary)</label>
                            <input
                                {...register("imagenArchivo")}
                                type="file"
                                id="imagenArchivo"
                                accept="image/jpeg,image/png,image/webp"
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="imagen">…o URL de la imagen</label>
                            <input
                                {...register("imagen")}
                                type="url"
                                id="imagen"
                                name="imagen"
                                placeholder="https://ejemplo.com/imagen.jpg"
                            />
                        </div>
                        <div className="form-group form-group-full">
                            <label htmlFor="descripcion">Descripción</label>
                            <textarea
                                id="descripcion"

                                {...register("descripcion",)}
                                rows={4}
                                placeholder="Ingresá una descripción"
                                required
                                defaultValue={""}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="precio">Precio base (desde)</label>
                            <input
                                type="number"
                                id="precio"
                                name="precio"
                                placeholder="$ 0"
                                min={0}
                                step="0.01"
                                {...register("precio", { valueAsNumber: true })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="categoria">Categoría</label>
                            <select id="categoria" name="categoria" defaultValue="" {...register("categoria",)} required>
                                <option value="" disabled>
                                    Seleccioná una categoría
                                </option>
                                {categorias.map((categoria) => (
                                    <option key={categoria.value} value={categoria.value}>
                                        {categoria.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label htmlFor="stock">Stock</label>
                            <input
                                type="number"
                                id="stock"

                                {...register("stock", { valueAsNumber: true })}
                                placeholder="Cantidad disponible"
                                min={0}
                                step={1}
                                required
                            />
                        </div>
                        {/* ---- PÁGINA DEL PRODUCTO (OPCIONAL) ----
                            Lo que ve el cliente al entrar al producto. Todos los campos son opcionales:
                            si quedan vacíos, se usa el texto de la categoría (el que se ve de ejemplo en gris).
                            Va en un <details> cerrado: se despliega solo si lo querés cambiar. */}
                        <details
                            className="form-group form-group-full form-opcional"
                            open={opcionalAbierto}
                            onToggle={(e) => setOpcionalAbierto(e.currentTarget.open)}
                        >
                            <summary>
                                <span className="form-subtitulo">Página del producto (opcional)</span>
                                <span className="form-ayuda">
                                    Medidas con precio, textos y aviso. Si no completás nada, se usan los de la categoría.
                                </span>
                            </summary>

                            <div className="form-grid">
                                <div className="form-group form-group-full">
                                    <label htmlFor="subtitulo">Subtítulo (opcional)</label>
                                    <input
                                        type="text"
                                        id="subtitulo"
                                        {...register("subtitulo")}
                                        placeholder={`Ej: ${ejemplo.subtitulo}`}
                                        maxLength={150}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="detallePrecio">Nota del precio (opcional)</label>
                                    <input
                                        type="text"
                                        id="detallePrecio"
                                        {...register("detallePrecio")}
                                        placeholder={`Ej: ${ejemplo.detallePrecio}`}
                                        maxLength={100}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="tituloMedidas">Título de las medidas (opcional)</label>
                                    <input
                                        type="text"
                                        id="tituloMedidas"
                                        {...register("tituloMedidas")}
                                        placeholder={`Ej: ${ejemplo.tituloMedidas}`}
                                        maxLength={60}
                                    />
                                </div>
                                <div className="form-group form-group-full">
                                    <label htmlFor="medidasTexto">Medidas y precios (opcional, una por línea: medida = precio)</label>
                                    <textarea
                                        id="medidasTexto"
                                        {...register("medidasTexto")}
                                        rows={4}
                                        placeholder={"Ej:\n1/2 mt = 15000\n1 mt = 28000\n2 mts = 52000"}
                                    />
                                    <small className="form-ayuda">
                                        Vacío = se usan las medidas de la categoría con el precio base. Si una medida no tiene
                                        precio, se cobra el precio base. La "Medida personalizada" no va acá: aparece sola si
                                        completás el precio por m².
                                    </small>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="precioPorM2">Precio por m² (opcional)</label>
                                    <input
                                        type="number"
                                        id="precioPorM2"
                                        {...register("precioPorM2", { valueAsNumber: true })}
                                        placeholder="Vacío = sin medida personalizada"
                                        min={0}
                                        step="0.01"
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="aviso">Aviso importante (opcional)</label>
                                    <input
                                        type="text"
                                        id="aviso"
                                        {...register("aviso")}
                                        placeholder={`Ej: ${ejemplo.aviso}`}
                                        maxLength={200}
                                    />
                                </div>
                            </div>
                        </details>
                        <div className="form-group">
                            <label htmlFor="destacado" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <input
                                    type="checkbox"
                                    id="destacado"
                                    {...register("destacado")}
                                    style={{ width: "auto" }}
                                />
                                Destacado (aparece en el inicio)
                            </label>
                        </div>
                        {/* ETIQUETA de la tarjeta (también se puede cambiar desde la tabla) */}
                        <div className="form-group">
                            <label htmlFor="etiqueta">Etiqueta</label>
                            <select id="etiqueta" {...register("etiqueta")}>
                                <option value="">Sin etiqueta</option>
                                <option value="promocion">Promoción</option>
                                <option value="mas-vendido">Más vendido</option>
                                <option value="nuevo">Nuevo</option>
                            </select>
                        </div>
                        {/* El precio de promoción solo aparece si la etiqueta es "Promoción" */}
                        {etiquetaElegida === "promocion" && (
                            <div className="form-group">
                                <label htmlFor="precioPromocion">Precio de promoción ($)</label>
                                <input
                                    type="number"
                                    id="precioPromocion"
                                    {...register("precioPromocion", { valueAsNumber: true })}
                                    min={1}
                                    placeholder="Ej: 15000"
                                    required
                                />
                                <small className="ayuda-promocion">
                                    Ej: si el precio es $20.000 y acá ponés 15000, la tienda muestra
                                    <s> $20.000</s> → $15.000 (-25%). Tiene que ser menor al precio.
                                </small>
                            </div>
                        )}
                    </div>
                    <div className="form-actions">
                        <label htmlFor="toggle-product-form" className="btn-cancel">
                            Cancelar
                        </label>
                        <button type="submit" className="btn-confirm">
                            {editingProductId ? "Guardar cambios" : "Agregar"}
                        </button>
                    </div>
                </form>



                {/* CARDS */}
                <section className="cards">
                    <div className="card">
                        <span className="titulocard">Total productos</span>
                        <h2>{totalProductos}</h2>
                    </div>
                    <div className="card">
                        <span className="titulocard">Productos activos</span>
                        <h2>{productosActivos}</h2>
                    </div>
                    <div className="card">
                        <span className="titulocard">Categorías</span>
                        <h2>{totalCategorias}</h2>
                    </div>
                    <div className="card">
                        <span className="titulocard">Stock bajo</span>
                        <h2>{stockBajo}</h2>
                    </div>
                </section>



                {/* TABLA */}
                <section className="table-box">
                    <div className="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Foto</th>
                                    <th>Nombre</th>
                                    <th>Descripción</th>
                                    <th>Stock</th>
                                    <th>Fecha</th>
                                    <th>Precio</th>
                                    <th>Destacado</th>
                                    <th>Etiqueta</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => {
                                    return <ProductRow key={product.id} 
                                                       product={product} 
                                                       handleEdit={handleEdit}
                                                       handleDelete={handleDelete}
                                                       handleDestacado={handleDestacado}
                                                       handleEtiqueta={handleEtiqueta} />;
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </>

    );
}

export default AdminProductos;
