import Product from "../models/Product.model.js";

// Arma los datos del producto a partir del body (y de la imagen subida, si hay).
// Con multipart/form-data todos los campos llegan como texto: Mongoose los convierte a Number.
// Las medidas llegan como texto desde el formulario del admin, una por línea,
// con el precio después de un "=":
//     1/2 mt = 15000
//     1 mt = 28000
//     2 mts            ← sin precio: se cobra el precio base del producto
// Las paso a una lista de objetos: [{ nombre: "1/2 mt", precio: 15000 }, ...]
function leerMedidas(medidas) {
    if (medidas === undefined) return undefined;

    // Si ya viene como lista (por ejemplo desde Postman con JSON), la uso tal cual
    let lineas = medidas;
    if (typeof medidas === "string") {
        try {
            lineas = JSON.parse(medidas);
        } catch {
            lineas = medidas.split("\n");
        }
    }
    if (!Array.isArray(lineas)) return [];

    return lineas
        .map((linea) => {
            if (typeof linea === "object" && linea !== null) {
                return { nombre: String(linea.nombre ?? "").trim(), precio: linea.precio };
            }
            const [nombre, precio] = String(linea).split("=");
            return { nombre: nombre.trim(), precio: precio };
        })
        .filter((m) => m.nombre)
        .map((m) => {
            // "$ 15.000" → 15000 (saco el $, los puntos de miles y los espacios)
            const numero = Number(String(m.precio ?? "").replace(/[$\s.]/g, "").replace(",", "."));
            return Number.isFinite(numero) && String(m.precio ?? "").trim() !== ""
                ? { nombre: m.nombre, precio: numero }
                : { nombre: m.nombre };
        })
        .slice(0, 20);
}

function datosDelProducto(req) {
    const { name, description, price, category, stock, image, featured, etiqueta, precioPromocion } = req.body ?? {};
    const { subtitulo, detallePrecio, tituloMedidas, medidas, aviso, precioPorM2 } = req.body ?? {};
    const datos = { name, description, price, category, stock, image, featured };

    // Textos de la página del producto. Acá un texto vacío SÍ se guarda (vacío = usar
    // el de la categoría), por eso no pasan por el filtro de abajo que saca los "".
    const textos = { subtitulo, detallePrecio, tituloMedidas, aviso };

    // Si subieron un archivo, Cloudinary deja la URL pública en req.file.path
    if (req.file) datos.image = req.file.path;

    // Sacamos lo que no vino, para no pisar datos con undefined al actualizar
    Object.keys(datos).forEach((k) => (datos[k] === undefined || datos[k] === "") && delete datos[k]);

    Object.entries(textos).forEach(([k, v]) => v !== undefined && (datos[k] = String(v).trim()));
    const listaMedidas = leerMedidas(medidas);
    if (listaMedidas !== undefined) datos.medidas = listaMedidas;

    // Etiqueta de la tarjeta ("" = ninguna) y precio de la promoción
    if (etiqueta !== undefined) datos.etiqueta = String(etiqueta);
    if (precioPromocion !== undefined) datos.precioPromocion = Math.max(0, Number(precioPromocion) || 0);

    // Precio por m² para la medida personalizada ("" o 0 = no se ofrece)
    if (precioPorM2 !== undefined) datos.precioPorM2 = Math.max(0, Number(precioPorM2) || 0);

    return datos;
}

// Escapa los caracteres especiales de las expresiones regulares (. * + ? etc.)
// para que si alguien busca "vinilo (rojo)" no rompa la búsqueda.
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Ordenamientos permitidos (el "-" adelante significa de mayor a menor)
const ORDENES_PERMITIDOS = ["price", "-price", "createdAt", "-createdAt", "name", "-name", "stock", "-stock"];

// GET /api/products  (público)
// Los filtros viajan como QUERY PARAMS (lo que va después del "?" en la URL)
// y se aplican directo en la base de datos, en vez de traer todo y filtrar en el frontend.
//
// Ejemplos:
//   /api/products?qname=vinilo                  → nombre que contenga "vinilo" (sin importar mayúsculas)
//   /api/products?featured=true&limit=3         → 3 productos destacados (para el inicio)
//   /api/products?minStock=0                    → solo con stock mayor a 0  ($gt)
//   /api/products?minPrice=1000&maxPrice=20000  → rango de precio ($gte / $lte)
//   /api/products?category=carteleria           → por categoría
//   /api/products?sort=-price                   → de mayor a menor precio
//   /api/products?limit=12&page=2               → paginación: 12 por página, página 2
//   /api/products?fields=name,price             → solo esas propiedades (select)
//   Se pueden combinar: /api/products?qname=dtf&minStock=0&sort=price&limit=12&page=1
async function getProducts(req, res) {
    try {
        const { qname, category, featured, minStock, minPrice, maxPrice, sort, fields } = req.query;

        // 1. FILTRO: vamos armando el objeto de búsqueda solo con lo que vino
        const filtro = {};

        // Búsqueda por nombre con expresión regular. La opción "i" = insensible a mayúsculas.
        if (qname) {
            filtro.name = { $regex: escaparRegex(qname.trim()), $options: "i" };
        }

        if (category) filtro.category = category;

        if (featured === "true") filtro.featured = true;
        // /api/products?etiqueta=promocion → solo los productos en promoción
        if (req.query.etiqueta) filtro.etiqueta = String(req.query.etiqueta);

        // $gt = "greater than" (mayor que). Ej: minStock=0 → stock > 0
        if (minStock !== undefined && minStock !== "") {
            filtro.stock = { $gt: Number(minStock) };
        }

        // $gte = mayor o igual, $lte = menor o igual
        if (minPrice || maxPrice) {
            filtro.price = {};
            if (minPrice) filtro.price.$gte = Number(minPrice);
            if (maxPrice) filtro.price.$lte = Number(maxPrice);
        }

        // 2. PAGINACIÓN: limit = cuántos por página, page = qué página.
        // skip = cuántos saltear. Ej: limit 12, página 3 → salteo los primeros 24.
        // Sin limit, se devuelven todos (lo usa el panel de admin).
        const limit = Math.min(Math.max(Number(req.query.limit) || 0, 0), 100);
        const page = Math.max(Number(req.query.page) || 1, 1);
        const skip = limit ? (page - 1) * limit : 0;

        // 3. ORDEN (sort): solo los permitidos; por defecto, los más nuevos primero
        const orden = ORDENES_PERMITIDOS.includes(sort) ? sort : "-createdAt";

        // 4. SELECT: qué propiedades devolver. "name,price" → "name price"
        const seleccion = fields ? fields.split(",").map((f) => f.trim()).join(" ") : "";

        // Ejecutamos la consulta y, al mismo tiempo, contamos cuántos hay en total
        const [productos, total] = await Promise.all([
            Product.find(filtro).select(seleccion).sort(orden).skip(skip).limit(limit),
            Product.countDocuments(filtro),
        ]);

        return res.status(200).send({
            success: true,
            message: "Productos obtenidos correctamente",
            products: productos,
            total,
            page,
            limit,
            totalPages: limit ? Math.ceil(total / limit) : 1,
        });
    } catch (error) {
        console.error("Error al obtener los productos:", error);
        return res.status(500).send({ success: false, message: "Error al obtener los productos" });
    }
}

// GET /api/products/:id  (público)
async function getProductById(req, res) {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).send({ success: false, message: "Producto no encontrado" });
        }
        return res.status(200).send({
            success: true,
            message: "Producto obtenido correctamente",
            product,
        });
    } catch (error) {
        console.log("Error al obtener el producto por ID:", error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del producto no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al obtener el producto por ID" });
    }
}

// POST /api/products  (admin, con imagen)
async function createProduct(req, res) {
    try {
        const nuevoProducto = new Product(datosDelProducto(req));
        await nuevoProducto.save();

        return res.status(201).send({
            success: true,
            message: "Producto creado correctamente",
            product: nuevoProducto,
        });
    } catch (error) {
        console.error("Error al crear el producto:", error);
        if (error.name === "ValidationError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al crear el producto" });
    }
}

// PUT /api/products/:id  (admin, imagen opcional)
async function updateProduct(req, res) {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(req.params.id, datosDelProducto(req), {
            returnDocument: "after",
            runValidators: true,
        });

        if (!updatedProduct) {
            return res.status(404).send({ success: false, message: "Producto no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Producto actualizado correctamente",
            product: updatedProduct,
        });
    } catch (error) {
        console.log(error);
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al actualizar el producto" });
    }
}

// DELETE /api/products/:id  (admin)
async function deleteProduct(req, res) {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);

        if (!deletedProduct) {
            return res.status(404).send({ success: false, message: "Producto no encontrado" });
        }
        return res.status(200).send({
            success: true,
            message: "Producto eliminado correctamente",
            product: deletedProduct,
        });
    } catch (error) {
        console.error("Error al eliminar el producto:", error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del producto no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al eliminar el producto" });
    }
}

export { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
