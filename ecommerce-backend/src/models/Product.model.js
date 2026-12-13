// En el modelo definimos la estructura de los documentos de la colección de productos.
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            minLength: 3,
            maxLength: 100,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            minLength: 2,
            maxLength: 500,
            trim: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        // Guardamos el NOMBRE de la categoría (la lista de categorías vive en /api/categories)
        category: {
            type: String,
            trim: true,
        },
        // URL pública de la imagen en Cloudinary
        image: {
            type: String,
            trim: true,
        },
        stock: {
            type: Number,
            min: 0,
            default: 0,
        },
        // ---- Textos de la página del producto (los carga el admin) ----
        // Si alguno queda vacío, la tienda usa el de la categoría del producto.
        subtitulo: { type: String, trim: true, maxLength: 150 },      // ej: "Plancha a partir de 1/2 metro"
        detallePrecio: { type: String, trim: true, maxLength: 100 },  // ej: "Cotización según medida"
        tituloMedidas: { type: String, trim: true, maxLength: 60 },   // ej: "Medidas de plancha"
        // Medidas con su precio, ej: [{ nombre: "1/2 mt", precio: 15000 }, { nombre: "1 mt", precio: 28000 }]
        // Si una medida no tiene precio, se cobra el precio base del producto ("price").
        medidas: {
            type: [
                {
                    _id: false,
                    nombre: { type: String, trim: true, required: true, maxLength: 60 },
                    precio: { type: Number, min: 0 },
                },
            ],
            default: undefined,
        },
        // Para la "Medida personalizada": el cliente escribe ancho y alto (en cm) y el precio
        // se calcula por metro cuadrado. Si es 0 o no está, no se ofrece medida personalizada.
        precioPorM2: { type: Number, min: 0 },
        aviso: { type: String, trim: true, maxLength: 200 },          // ej: "Enviar el archivo en png"
        // Si es true, el producto aparece en "Productos destacados" del inicio
        featured: {
            type: Boolean,
            default: false,
        },

        // ETIQUETA de la tarjeta (además de "featured"):
        //   ""            → sin etiqueta
        //   "promocion"   → muestra el precio anterior tachado y cobra "precioPromocion"
        //   "mas-vendido" → etiqueta "Más vendido"
        //   "nuevo"       → etiqueta "Nuevo"
        etiqueta: {
            type: String,
            enum: ["", "promocion", "mas-vendido", "nuevo"],
            default: "",
        },
        // Precio de promoción (ej: antes 20000, ahora 15000). Solo se usa si la etiqueta
        // es "promocion" y es MENOR que el precio. 0 = sin precio de promoción.
        precioPromocion: { type: Number, min: 0, default: 0 },
    },
    {
        timestamps: true, // Agrega createdAt y updatedAt automáticamente
        versionKey: false,
    }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
