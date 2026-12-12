import mongoose from "mongoose";
const { Schema, model } = mongoose;

// Estados posibles de un pedido (el admin los cambia desde el panel)
export const ESTADOS_PEDIDO = ["pendiente", "pagado", "en-proceso", "finalizado", "cancelado"];

// Cada ítem referencia al producto por su ID y guarda una "foto" del nombre, precio
// e imagen al momento de la compra (si mañana cambia el precio, la orden vieja no cambia).
const orderItemSchema = new Schema(
    {
        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
        image: { type: String },
        medida: { type: String, trim: true }, // ej: "28cm Ancho x 50cm Largo"
        // Archivo (diseño) que mandó el cliente para este producto, guardado en Cloudinary
        archivo: {
            url: { type: String, trim: true },
            nombre: { type: String, trim: true },
        },
    },
    { _id: false }
);

// Datos de entrega que completa el cliente antes de pagar.
// Los guardo dentro del pedido (y no en el usuario) porque cada compra puede ir
// a una dirección distinta o la puede retirar otra persona.
export const METODOS_ENTREGA = ["envio", "retiro"];

const envioSchema = new Schema(
    {
        titular: { type: String, required: true, trim: true, maxlength: 80 }, // quién recibe o retira
        dni: { type: String, required: true, trim: true, maxlength: 15 },
        telefono: { type: String, required: true, trim: true, maxlength: 30 },
        metodo: { type: String, enum: METODOS_ENTREGA, default: "envio" }, // envío a domicilio o retiro en el local
        // La dirección solo es obligatoria si es envío (eso se valida en el controller)
        direccion: { type: String, trim: true, maxlength: 120 },
        ciudad: { type: String, trim: true, maxlength: 60 },
        provincia: { type: String, trim: true, maxlength: 60 },
        codigoPostal: { type: String, trim: true, maxlength: 10 },
        notas: { type: String, trim: true, maxlength: 300 }, // ej: "Tocar timbre 2B"
    },
    { _id: false }
);

const orderSchema = new Schema(
    {
        items: {
            type: [orderItemSchema],
            validate: {
                validator: (items) => items.length > 0,
                message: "La orden tiene que tener al menos un producto",
            },
        },
        // Costo del envío a domicilio (0 si lo retira en el local). Ya está sumado en "total".
        costoEnvio: { type: Number, min: 0, default: 0 },
        total: { type: Number, required: true, min: 0 },
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },

        // Datos de envío / retiro (ver envioSchema arriba)
        envio: { type: envioSchema },

        // "pendiente" hasta que MercadoPago confirma el pago (webhook) o el admin lo cambia
        status: { type: String, enum: ESTADOS_PEDIDO, default: "pendiente" },
        // true si lo canceló el sistema por estar 3 días sin pagar (ver orders.controller).
        // Si al final MercadoPago avisa que se pagó, el pedido vuelve a "pagado".
        canceladoPorAbandono: { type: Boolean, default: false },

        paymentMethod: { type: String, default: "Mercado Pago" },
        paymentId: { type: String }, // id del pago en MercadoPago, ej: "PAY01J67CQQH5904WDBVZEM4JMEP3"

        // Datos de la orden de pago en MercadoPago (API de Orders).
        // Los guardo para poder consultar el pago después y para que, si el cliente
        // cierra la pestaña, el link para pagar no se pierda.
        mpOrderId: { type: String },   // id de la orden en MP, ej: "ORDTST01M9C41JPRXP3NPHTG4JWGM3Q"
        checkout_url: { type: String }, // link de MP para ir a pagar

        // Lo que responde MercadoPago al consultar la orden (GET /v1/orders/:id).
        // Lo guardo para ver en el panel CÓMO se pagó, sin tener que entrar a MercadoPago.
        mpStatus: { type: String },        // ej: "processed" (pagada), "action_required" (falta pagar)
        mpStatusDetail: { type: String },  // ej: "accredited" (acreditado)
        mpPaidAmount: { type: Number },    // total_paid_amount: lo que efectivamente pagó
        paymentMethodId: { type: String }, // ej: "master", "visa", "pagofacil"
        paymentType: { type: String },     // ej: "credit_card", "debit_card", "ticket"
        installments: { type: Number },    // cuotas
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const Order = model("Order", orderSchema);
export default Order;
