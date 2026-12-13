import Order, { ESTADOS_PEDIDO, METODOS_ENTREGA } from "../models/Order.model.js";
import Product from "../models/Product.model.js";

// ===========================================================
// FUNCIÓN AUXILIAR: pedirOrdenDePago
// ===========================================================
// La saqué afuera de createOrder para que createOrder quede más corta y fácil de leer.
function pedirOrdenDePago(body, idempotencyKey, token) {
    // Uso fetch (viene incluido en Node 18+), así no instalo nada extra.
    // El endpoint /v1/orders es el de la API de Orders de Checkout Pro.
    return fetch("https://api.mercadopago.com/v1/orders", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            // Así MercadoPago sabe que el pedido viene de MI cuenta
            Authorization: `Bearer ${token}`,
            // La documentación lo pide como obligatorio. Sirve para que, si el mismo
            // pedido llega dos veces (doble click, internet que se corta y se reenvía),
            // MercadoPago NO cree dos órdenes de pago iguales.
            "X-Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(body),
        // Si MercadoPago no contesta en 10 segundos, corto el pedido.
        // Sin esto, la tienda se quedaba en "Redirigiendo a Mercado Pago..." para siempre.
        signal: AbortSignal.timeout(10000),
    });
}

// ===========================================================
// FUNCIÓN AUXILIAR: validarEnvio
// ===========================================================
// Revisa los datos de entrega que manda el cliente. Devuelve un mensaje de error
// si falta algo, o null si está todo bien.
// Lo valido acá en el backend aunque el formulario del frontend ya lo valide,
// porque alguien podría mandar el pedido directo (por ejemplo, con Postman).
function validarEnvio(envio) {
    if (!envio || typeof envio !== "object") return "Faltan los datos de envío";

    const texto = (valor) => String(valor ?? "").trim();

    if (texto(envio.titular).length < 3) return "Falta el nombre del titular";
    if (!/^\d{7,9}$/.test(texto(envio.dni).replace(/\./g, ""))) return "El DNI no es válido";
    if (texto(envio.telefono).replace(/\D/g, "").length < 8) return "El teléfono no es válido";
    if (!METODOS_ENTREGA.includes(envio.metodo)) return "Elegí envío a domicilio o retiro en el local";

    // Si lo retira en el local no hace falta la dirección
    if (envio.metodo === "envio") {
        if (!texto(envio.direccion)) return "Falta la dirección";
        if (!texto(envio.ciudad)) return "Falta la ciudad";
        if (!texto(envio.provincia)) return "Falta la provincia";
        if (!texto(envio.codigoPostal)) return "Falta el código postal";
    }

    return null;
}

// Costo del envío a domicilio. Lo leo del .env (COSTO_ENVIO=5000) así lo cambio
// sin tocar el código. Si no está, el envío no tiene costo.
const costoEnvio = () => Math.max(0, Number(process.env.COSTO_ENVIO) || 0);

// Error "del cliente" (datos mal mandados, sin stock...): lo respondo con 400
// y con el mensaje tal cual, porque le sirve al cliente para saber qué cambiar.
class ErrorDePedido extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.status = 400;
    }
}

// ===========================================================
// FUNCIÓN AUXILIAR: precioSegunMedida
// ===========================================================
// El precio de un producto depende de la medida que eligió el cliente:
//   - Medida de la lista con precio (ej: "1 mt" = $28.000) → ese precio
//   - Medida personalizada (ancho × alto en cm) → metros cuadrados × precioPorM2,
//     con el precio base como mínimo (así un cartel de 1 x 1 cm no sale $3)
//   - Sin medida, o una medida sin precio → el precio base del producto
// Devuelve { precio, medida } (medida = el texto que se guarda en el pedido)
// o tira un ErrorDePedido si la medida no es válida.
// PROMOCIÓN: el admin carga el precio de promoción (ej: 20000 → 15000).
// El precio base pasa a ser el de promoción, y las otras medidas bajan en la misma
// proporción (15000 / 20000 = 75%). Redondeado a pesos.
// Es la MISMA cuenta que hacen la tarjeta y la página del producto en el frontend.
function aplicarDescuento(productDB, precio) {
    const precioBase = Number(productDB.price);
    const promo = Number(productDB.precioPromocion) || 0;
    const enPromocion = productDB.etiqueta === "promocion" && promo > 0 && promo < precioBase;
    return enPromocion ? Math.round((precio * promo) / precioBase) : precio;
}

function precioSegunMedida(productDB, item) {
    const { precio, medida } = precioSinDescuento(productDB, item);
    return { precio: aplicarDescuento(productDB, precio), medida };
}

// Precio de lista según la medida (sin descuento)
function precioSinDescuento(productDB, item) {
    // Medida personalizada: ancho y alto en centímetros
    if (item.personalizada) {
        const ancho = Number(item.personalizada.ancho);
        const alto = Number(item.personalizada.alto);

        if (!(productDB.precioPorM2 > 0)) {
            throw new ErrorDePedido(`"${productDB.name}" no se vende en medida personalizada`);
        }
        if (!(ancho > 0 && alto > 0 && ancho <= 10000 && alto <= 10000)) {
            throw new ErrorDePedido(`La medida personalizada de "${productDB.name}" no es válida`);
        }

        const metrosCuadrados = (ancho * alto) / 10000; // cm² → m²
        const precio = Math.max(productDB.price, Math.round(metrosCuadrados * productDB.precioPorM2));
        return { precio, medida: `${ancho} x ${alto} cm (personalizada)` };
    }

    const medida = item.medida ? String(item.medida).slice(0, 100) : undefined;
    const deLaLista = productDB.medidas?.find((m) => m.nombre === medida);

    // Si eligió una medida de la lista que tiene precio, se cobra ese
    if (deLaLista && deLaLista.precio !== undefined && deLaLista.precio !== null) {
        return { precio: deLaLista.precio, medida };
    }
    return { precio: productDB.price, medida };
}

// Solo acepto archivos que estén en NUESTRO Cloudinary: así nadie guarda en un pedido
// un link a cualquier página de internet.
function leerArchivo(archivo) {
    if (!archivo?.url) return undefined;
    const nuestro = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;
    if (!String(archivo.url).startsWith(nuestro)) {
        throw new ErrorDePedido("El archivo adjunto no es válido. Volvé a subirlo.");
    }
    return { url: String(archivo.url), nombre: String(archivo.nombre || "archivo").slice(0, 120) };
}

// ===========================================================
// FUNCIÓN AUXILIAR: validateProducts  (como en el ejemplo del profe)
// ===========================================================
// Valida los productos del carrito contra la base y arma los items del pedido.
// Si algo está mal, tira un ErrorDePedido (lo agarra el catch de createOrder).
// Devuelve: { itemsOrden, mpItems, total }
//   - itemsOrden: lo que guardo en MI base
//   - mpItems: lo que le mando a MercadoPago
//   - total: calculado con los precios de la base
async function validateProducts(items, totalEnviado) {
    // Busco TODOS los productos en UNA sola consulta ($in = "que esté en esta lista").
    // El profe hace un findById por producto adentro del for: con 10 productos son
    // 10 consultas a la base. Así es una sola.
    // Acepto product, _id o id porque según la pantalla el frontend lo manda con nombres distintos.
    const ids = items.map((item) => String(item.product || item._id || item.id));

    // Si algún id no tiene el formato de MongoDB, ni consulto (evito un CastError)
    if (ids.some((id) => !/^[a-f\d]{24}$/i.test(id))) {
        throw new ErrorDePedido("Uno de los productos del carrito no es válido");
    }
    const productos = await Product.find({ _id: { $in: ids } });

    // Sumo cuánto se pide de CADA producto. Hace falta porque el mismo producto puede
    // estar 2 veces en el carrito con medidas distintas (ej: 2 carteles de 50cm y 1 de 1m):
    // el stock tiene que alcanzar para los 3, no para cada línea por separado.
    const cantidadPorProducto = {};

    const itemsOrden = [];
    const mpItems = [];
    let totalCalculado = 0;

    for (const item of items) {
        const id = String(item.product || item._id || item.id);
        const productDB = productos.find((p) => p._id.toString() === id);

        // Se borró mientras el cliente lo tenía en el carrito
        if (!productDB) {
            throw new ErrorDePedido("Uno de los productos del carrito ya no está disponible");
        }

        // Mínimo 1 unidad y número entero: así nadie manda cantidad 0, negativa o 1.5
        const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));

        // Precio según la medida elegida (o el personalizado por ancho × alto)
        const { precio, medida } = precioSegunMedida(productDB, item);
        const archivo = leerArchivo(item.archivo);

        // Si el precio que vio el cliente no es el de la base, es porque cambió
        // (el carrito queda guardado en el navegador y puede tener precios viejos).
        // A diferencia del profe, le explico QUÉ pasó, así sabe qué hacer.
        // Comparo con un margen de 1 peso porque la tarjeta del producto redondea el precio
        // (Math.round): si el producto sale $999,50, el carrito guarda $1000.
        if (item.price !== undefined && Math.abs(Number(item.price) - precio) > 1) {
            throw new ErrorDePedido(
                `El precio de "${productDB.name}" cambió. Sacalo y volvé a agregarlo al carrito para ver el precio nuevo.`
            );
        }

        // Stock: sumo lo que ya pidió de este producto en otras líneas del carrito
        cantidadPorProducto[id] = (cantidadPorProducto[id] || 0) + quantity;
        if (cantidadPorProducto[id] > productDB.stock) {
            throw new ErrorDePedido(
                productDB.stock > 0
                    ? `De "${productDB.name}" nos quedan ${productDB.stock} unidad(es)`
                    : `"${productDB.name}" no tiene stock en este momento`
            );
        }

        // El precio SIEMPRE sale de la base, nunca del frontend
        totalCalculado += precio * quantity;

        itemsOrden.push({
            product: productDB._id,
            // Guardo nombre, precio e imagen como una "foto" del momento de la compra:
            // si mañana cambio el precio del producto, este pedido viejo no cambia.
            name: productDB.name,
            price: precio, // el de la medida elegida
            quantity,
            image: productDB.image,
            medida,
            archivo,
        });

        mpItems.push({
            title: productDB.name,
            // MercadoPago pide los montos como TEXTO con 2 decimales: 23123 → "23123.00"
            unit_price: precio.toFixed(2),
            quantity,
            // El profe manda solo title, unit_price y quantity. Yo agrego:
            description: medida || productDB.name, // la medida, así se ve qué tamaño compró
            external_code: productDB._id.toString(), // MI id del producto
            ...(productDB.image && { picture_url: productDB.image }), // la foto de Cloudinary
        });
    }

    // Igual que el profe: si el total que vio el cliente no coincide con el calculado,
    // algo cambió (o alguien tocó el precio con F12). Mejor frenar que cobrar otra cosa.
    // (con el mismo margen por redondeo: 1 peso por cada unidad)
    const unidades = Object.values(cantidadPorProducto).reduce((a, b) => a + b, 0);
    if (totalEnviado !== undefined && Math.abs(Number(totalEnviado) - totalCalculado) > unidades) {
        throw new ErrorDePedido("El total del carrito cambió. Revisá el carrito y volvé a intentar.");
    }

    return { itemsOrden, mpItems, total: totalCalculado };
}

// ===========================================================
// GET /api/orders/costo-envio  (público)
// ===========================================================
// Lo pide el formulario de datos de envío para mostrar cuánto sale antes de pagar.
function getCostoEnvio(req, res) {
    return res.status(200).send({ success: true, costoEnvio: costoEnvio() });
}

// ===========================================================
// POST /api/orders  (usuario logueado)
// ===========================================================
// Crea el pedido en MI base y, en el mismo paso, la orden de pago en MercadoPago.
// Antes el frontend hacía 2 pedidos (uno para guardar y otro para pagar);
// ahora hace uno solo, como en el ejemplo del profe.
async function createOrder(req, res) {
    try {
        // El total que manda el frontend NO lo uso para cobrar: cualquiera puede abrir F12
        // y cambiarlo. Lo uso solo para comparar con el que calculo yo (validateProducts).
        const { items, envio, total: totalEnviado } = req.body ?? {};

        // Si el carrito viene vacío no tiene sentido seguir: corto acá con 400 (error del cliente)
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).send({ success: false, message: "La orden no tiene productos" });
        }

        // Sin datos de entrega no sé a quién ni a dónde mandar el pedido
        const errorEnvio = validarEnvio(envio);
        if (errorEnvio) {
            return res.status(400).send({ success: false, message: errorEnvio });
        }

        // Valido los productos y obtengo sus precios desde la DB (stock, precio, total)
        const { itemsOrden, mpItems, total: totalProductos } = await validateProducts(items, totalEnviado);

        // Si es envío a domicilio y hay costo de envío, lo sumo al total
        // y se lo mando a MercadoPago como un ítem más (así el cliente lo ve separado)
        const envioACobrar = envio.metodo === "envio" ? costoEnvio() : 0;
        const total = totalProductos + envioACobrar;
        if (envioACobrar > 0) {
            mpItems.push({
                title: "Envío a domicilio",
                unit_price: envioACobrar.toFixed(2),
                quantity: 1,
                description: `${envio.ciudad}, ${envio.provincia}`,
            });
        }

        // Create Order: guardo el pedido en MI base. Queda "pendiente" (es el default del modelo)
        // hasta que MercadoPago confirme el pago.
        // Lo guardo ANTES de ir a MercadoPago porque necesito su _id para mandárselo.
        const orderDB = await Order.create({
            items: itemsOrden,
            costoEnvio: envioACobrar,
            total,
            // El usuario sale del TOKEN (lo puso el middleware authenticate), no del body:
            // así nadie puede crear un pedido a nombre de otro.
            userId: req.user._id,
            // Copio campo por campo (y no "envio" entero) para guardar SOLO lo que espero,
            // aunque manden otras cosas en el body.
            envio: {
                titular: envio.titular,
                dni: String(envio.dni).replace(/\./g, ""),
                telefono: envio.telefono,
                metodo: envio.metodo,
                direccion: envio.metodo === "envio" ? envio.direccion : undefined,
                ciudad: envio.metodo === "envio" ? envio.ciudad : undefined,
                provincia: envio.metodo === "envio" ? envio.provincia : undefined,
                codigoPostal: envio.metodo === "envio" ? envio.codigoPostal : undefined,
                notas: envio.notas || undefined,
            },
        });

        // ---------------------------------------------
        // Preparamos datos para MP
        // ---------------------------------------------
        const orderId = orderDB._id.toString();

        // Uso el id del pedido como clave de idempotencia (igual que el profe):
        // como cada pedido tiene un id distinto, cada pedido genera UNA sola orden de pago.
        const idempotencyKey = orderId;

        // El token lo leo del .env: nunca se escribe directo en el código,
        // porque si subo el proyecto a GitHub quedaría a la vista de todos.
        const token = process.env.MP_ACCESS_TOKEN;

        // La dirección del frontend también sale del .env: en mi compu es localhost,
        // pero cuando lo suba a internet solo cambio el .env, no el código.
        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

        // ---------------------------------------------
        // Armamos el body (con los campos que pide la documentación de MP)
        // ---------------------------------------------
        const body = {
            // Para Checkout Pro el único valor posible es "online"
            type: "online",

            // MercadoPago pide los montos como TEXTO con 2 decimales.
            // toFixed(2) convierte 23123 en "23123.00".
            // Tiene que ser IGUAL a la suma de unit_price × quantity, si no MP lo rechaza:
            // por eso lo calculo con los mismos precios que mando en items.
            total_amount: total.toFixed(2),

            // Para Checkout Pro el único valor posible es "manual"
            processing_mode: "manual",

            // capture_mode NO lo mando: para Checkout Pro, MercadoPago usa "automatic_async"
            // por defecto (se ve en la respuesta). Si mando otro valor, puede rechazar la orden.

            // Mando el id de MI pedido. Cuando MercadoPago me avise que se pagó,
            // con este dato sé qué pedido tengo que pasar a "pagado".
            external_reference: orderId,

            // Descripción general que ve el cliente en MercadoPago
            description: `Pedido #${orderId.slice(-6).toUpperCase()} - LD Gráfica`,

            // Los productos (y el envío, si tiene costo) ya armados por validateProducts
            items: mpItems,

            config: {
                // A dónde vuelve el cliente después de pagar.
                // Son las 3 páginas que tengo en el frontend (App.jsx → /payment/.../:orderId)
                online: {
                // Agrego el id del pedido al final (como el profe), así la página de
                // resultado sabe QUÉ pedido tiene que verificar.
                    success_url: `${frontendUrl}/payment/success/${orderId}`,
                    failure_url: `${frontendUrl}/payment/failure/${orderId}`,
                    pending_url: `${frontendUrl}/payment/pending/${orderId}`,
                    // "approved" = si el pago sale bien, vuelve SOLO a la tienda
                    auto_return: "approved",
                },
            },
        };

        // ---------------------------------------------
        // Realizamos la petición a MP para generar la orden de pago
        // Integramos con Mercado Pago (Checkout Pro)
        // ---------------------------------------------
        const respuestaMP = await pedirOrdenDePago(body, idempotencyKey, token);

        // Paso la respuesta de MercadoPago a un objeto de JavaScript
        const ordenMP = await respuestaMP.json();

        // respuestaMP.ok es true si el status está entre 200 y 299
        if (!respuestaMP.ok) {
            // Muestro el error completo en la terminal (para mí, que soy el programador),
            // pero al cliente le muestro un mensaje que entienda.
            // Muestro TODO el error (con los detalles anidados), así veo qué campo no le gustó.
            // Antes, si MP rechazaba algo, reintentaba SIN auto_return y el pago andaba
            // pero sin volver solo a la tienda. Ahora prefiero ver el error y corregirlo.
            console.error("Error de MercadoPago:", JSON.stringify(ordenMP, null, 2));
            // 502 = "el servidor de otro lado (MercadoPago) falló", no fue culpa del cliente.
            // El pedido igual quedó guardado como "pendiente", no se pierde.
            return res.status(502).send({
                success: false,
                message: "Se guardó el pedido, pero no se pudo iniciar el pago con Mercado Pago",
            });
        }

        // Muestro en la terminal lo importante de la respuesta (como hace el profe),
        // así puedo comprobar que MercadoPago guardó las URLs y el auto_return.
        console.log("Orden de pago creada en MercadoPago:", {
            id: ordenMP.id,
            status: ordenMP.status,
            total_amount: ordenMP.total_amount,
            capture_mode: ordenMP.capture_mode,
            online: ordenMP.config?.online,
        });

        // Guardo en MI pedido el id de la orden de MercadoPago y el link de pago.
        // Así queda todo junto en la base: si mañana tengo que revisar un pago,
        // con el mpOrderId lo busco directo en MercadoPago.
        orderDB.mpOrderId = ordenMP.id;
        orderDB.checkout_url = ordenMP.checkout_url;
        await orderDB.save();

        // 201 = "Created": se creó algo nuevo (el pedido y la orden de pago)
        return res.status(201).send({
            success: true,
            message: "Orden creada correctamente",
            order: orderDB,
            mpOrderId: ordenMP.id,
            // El frontend usa este link para mandar al cliente a pagar
            checkout_url: ordenMP.checkout_url,
        });
    } catch (error) {
        // Errores de validateProducts (sin stock, precio que cambió...): el mensaje es para el cliente
        if (error instanceof ErrorDePedido) {
            return res.status(400).send({ success: false, message: error.message });
        }
        console.error("Error al crear la orden:", error);
        // ValidationError / CastError = datos mal mandados → es error del cliente (400)
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        // Cualquier otro error (base caída, MercadoPago que no contestó en 10 seg...) → 500
        return res.status(500).send({ success: false, message: "Error al crear la orden" });
    }
}

// GET /api/orders  (usuario logueado)
// El admin ve todas las órdenes; un cliente ve solo las suyas.
async function getOrders(req, res) {
    try {
        const filtro = req.user.role === "admin" ? {} : { userId: req.user._id };

        const orders = await Order.find(filtro)
            .populate("userId", "name email") // trae nombre y email del cliente
            .sort({ createdAt: -1 });

        return res.status(200).send({
            success: true,
            message: "Órdenes obtenidas correctamente",
            orders,
        });
    } catch (error) {
        console.error("Error al obtener las órdenes:", error);
        return res.status(500).send({ success: false, message: "Error al obtener las órdenes" });
    }
}

// PUT /api/orders/:id  (solo admin) → cambia el estado del pedido
// Body: { status: "pendiente" | "pagado" | "en-proceso" | "finalizado" | "cancelado" }
async function updateOrderStatus(req, res) {
    try {
        const { status } = req.body ?? {};

        if (!ESTADOS_PEDIDO.includes(status)) {
            return res.status(400).send({
                success: false,
                message: `Estado inválido. Puede ser: ${ESTADOS_PEDIDO.join(", ")}`,
            });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { returnDocument: "after", runValidators: true }
        ).populate("userId", "name email");

        if (!order) {
            return res.status(404).send({ success: false, message: "Pedido no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Estado del pedido actualizado",
            order,
        });
    } catch (error) {
        console.error("Error al actualizar el pedido:", error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del pedido no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al actualizar el pedido" });
    }
}

// DELETE /api/orders/:id  (solo admin)
async function deleteOrder(req, res) {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);

        if (!order) {
            return res.status(404).send({ success: false, message: "Pedido no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Pedido eliminado correctamente",
            order,
        });
    } catch (error) {
        console.error("Error al eliminar el pedido:", error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del pedido no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al eliminar el pedido" });
    }
}

// ===========================================================
// PEDIDOS ABANDONADOS
// ===========================================================
// Cada vez que alguien toca "Pagar" se crea un pedido "pendiente". Si después no paga,
// ese pedido queda pendiente para siempre y ensucia el panel.
// Esta función cancela los pendientes de más de 3 días. La llama index.js cada 1 hora.
// Uso 3 días (y no 1 hora) porque con Pago Fácil o Rapipago el cliente puede tardar
// en ir a pagar. Les pongo canceladoPorAbandono: si al final los pagan, vuelven a "pagado".
const HORAS_PARA_ABANDONO = 72;

async function cancelarPedidosAbandonados() {
    try {
        const limite = new Date(Date.now() - HORAS_PARA_ABANDONO * 60 * 60 * 1000);
        const resultado = await Order.updateMany(
            { status: "pendiente", createdAt: { $lt: limite } },
            { status: "cancelado", canceladoPorAbandono: true }
        );
        if (resultado.modifiedCount > 0) {
            console.log(`Pedidos abandonados cancelados: ${resultado.modifiedCount}`);
        }
    } catch (error) {
        console.error("Error al cancelar pedidos abandonados:", error.message);
    }
}

export { createOrder, getOrders, updateOrderStatus, deleteOrder, getCostoEnvio, cancelarPedidosAbandonados };
