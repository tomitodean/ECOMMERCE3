# E-commerce LD Gráfica — Tomás Dean

Proyecto Integrador (bootcamp Full Stack, EducaciónIT) — tercera entrega.

Tienda online de una gráfica (cartelería, DTF, corpóreos, gigantografías, impresión digital, banners y vinilos) con backend propio, base de datos en MongoDB Atlas y pagos con Mercado Pago.

```
ENTREGA 3/
├── ecommerce-backend/    ← API con Node.js, Express y MongoDB (puerto 3000)
├── ecommerce-frontend/   ← Tienda con React + Vite (puerto 5173)
└── postman/              ← Colección de Postman para probar la API
```

## Cómo correrlo

Se necesitan **dos terminales**, una para cada parte.

**Backend**
```bash
cd ecommerce-backend
npm install
# copiar .env.example como .env y completar las claves de MongoDB, JWT, Cloudinary y Mercado Pago
npm run seed             # crea los usuarios de prueba (solo la primera vez)
npm run seed:productos   # carga las categorías y los productos destacados (solo la primera vez)
npm run dev
```

**Frontend**
```bash
cd ecommerce-frontend
npm install
# opcional: crear un .env con VITE_API_BASE_URL=http://localhost:3000 (si no está, usa esa misma dirección)
npm run dev
```

Abrir http://localhost:5173

## Usuarios de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| admin | admin@admin.com | 1234 |
| client | cliente@cliente.com | 1234 |

Los datos para probar el pago (cuentas y tarjetas de prueba de Mercado Pago) están en `DATOS_PARA_CORRECCION.txt`.

## Qué tiene

- **Tienda:** catálogo con buscador, filtro por categoría y orden; detalle de producto con precio según la medida, medida personalizada (ancho × alto), cantidad y subida del archivo del diseño; carrito.
- **Compra:** datos de envío (envío a domicilio o retiro), pago con **Mercado Pago Checkout Pro (API de Orders)**, página de resultado que verifica el pago y "Mis pedidos" para el cliente.
- **Panel de admin:** pedidos (estado, datos de entrega, medio de pago, archivo del cliente y ticket para imprimir), productos (con foto en Cloudinary, medidas con precio y textos de la página) y usuarios.
- **Seguridad:** login con JWT, contraseñas con bcrypt, roles admin/client, rutas protegidas; el total, el stock y los precios se validan en el backend.

Más detalles de cada parte en `ecommerce-backend/README.md` y `ecommerce-frontend/README.md`.
