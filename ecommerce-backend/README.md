# ecommerce-backend — Tomás Dean

API REST del e-commerce (Proyecto Integrador, bootcamp Full Stack de EducaciónIT).

**Stack:** Node.js · Express · MongoDB Atlas (Mongoose) · JWT · bcrypt · Multer + Cloudinary · MercadoPago Checkout Pro (API de Orders)

## Cómo correrlo

```bash
npm install
cp .env.example .env   # y completá tus claves
npm run seed           # crea los usuarios de prueba
npm run dev
```

El servidor queda en `http://localhost:3000`.

## Usuarios de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| admin | admin@admin.com | 1234 |
| client | cliente@cliente.com | 1234 |

## Variables de entorno

Ver `.env.example`: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `MP_ACCESS_TOKEN`, `FRONTEND_URL`, `BACKEND_URL`, `COSTO_ENVIO` (costo del envío a domicilio en pesos; 0 = sin costo).

## Endpoints

Las rutas protegidas llevan el header `Authorization: Bearer <token>`.

### Usuarios `/api/users`
| Método | Ruta | Auth |
|---|---|---|
| GET | `/api/users` | admin |
| GET | `/api/users/:id` | token (el propio usuario o admin) |
| POST | `/api/users` | — (registro, avatar opcional en el campo `avatar`) |
| POST | `/api/users/login` | — |
| PUT | `/api/users/:id` | token (imagen en el campo `avatar`) |
| DELETE | `/api/users/:id` | admin |

### Productos `/api/products`
| Método | Ruta | Auth |
|---|---|---|
| GET | `/api/products` (acepta `?category=`) | — |
| GET | `/api/products/:id` | — |
| POST | `/api/products` | admin (imagen en el campo `image`) |
| PUT | `/api/products/:id` | admin (imagen opcional) |
| DELETE | `/api/products/:id` | admin |

### Órdenes `/api/orders`
| Método | Ruta | Auth |
|---|---|---|
| GET | `/api/orders/costo-envio` | — (costo del envío a domicilio) |
| GET | `/api/orders` | token (admin ve todas, cliente las suyas) |
| POST | `/api/orders` | token — guarda el pedido y crea la orden de pago en Mercado Pago |
| PUT | `/api/orders/:id` | admin (cambia el estado) |
| DELETE | `/api/orders/:id` | admin |

`POST /api/orders` recibe `items` (`product`, `quantity`, `medida` opcional) y `envio`
(`metodo`: `envio` o `retiro`, `titular`, `dni`, `telefono` y, si es envío, `direccion`, `ciudad`,
`provincia`, `codigoPostal`). Antes de guardar, `validateProducts` revisa en la base que cada
producto exista, que haya stock y que el precio no haya cambiado, y calcula el total.
Devuelve el pedido y el `checkout_url` de Mercado Pago para ir a pagar.

Los pedidos que quedan "pendientes" más de 3 días se cancelan solos (se revisa cada 1 hora).

### Categorías `/api/categories`
| Método | Ruta | Auth |
|---|---|---|
| GET | `/api/categories` | — |
| POST | `/api/categories` | admin |
| PUT | `/api/categories/:id` | admin |
| DELETE | `/api/categories/:id` | admin |

### Pagos `/api/payments` (Mercado Pago Checkout Pro — API de Orders)
| Método | Ruta | Auth |
|---|---|---|
| GET | `/api/payments/verify-order/:orderId` | token — consulta la orden en Mercado Pago (`GET /v1/orders/:id`) al volver de pagar y actualiza el pedido (sirve en localhost, donde el webhook no llega) |
| POST | `/api/payments/webhook` | — (lo llama Mercado Pago cuando cambia una orden) |

Cuando el pago se aprueba, el pedido pasa a "pagado", se guardan el medio de pago, las cuotas
y el monto pagado, y se descuenta el stock de los productos.

## Estructura

```
src/
├── index.js            ← arranca el servidor después de conectar a la BD
├── app.js              ← express, cors y routers
├── config/             ← db.js, cloudinary.js
├── middlewares/        ← auth.js (authenticate, isAdmin), upload (Multer + Cloudinary)
├── models/             ← User, Product, Order, Category
├── controllers/
└── routes/
seed.js                 ← usuarios de prueba
```
