# LD Gráfica — E-commerce (frontend)

Tienda online de **LD Gráfica**, una gráfica que ofrece cartelería, corpóreos, DTF UV, DTF textil, gigantografías, impresión digital, banners y vinilos.

**Tercera entrega del Proyecto Integrador.** La tienda ahora trabaja con un **backend propio** (Node.js + Express + MongoDB, carpeta `ecommerce-backend`): productos, usuarios, pedidos y pagos se guardan en MongoDB Atlas. En la segunda entrega los datos estaban en MockAPI.

## Páginas

| Página | Ruta | Qué hace |
|--------|------|----------|
| Inicio | `/` | Video de presentación, productos destacados (de MongoDB) y beneficios |
| Productos | `/products` | Catálogo con buscador (`?qname=`), filtro por categoría (`?category=`) y orden |
| Detalle de producto | `/products/:id` | Precio según la medida elegida, medida personalizada (ancho × alto), cantidad con total, subida del archivo del diseño y botón "Sin stock" |
| Registro | `/register` | Crea el usuario en el backend (contraseña hasheada con bcrypt) |
| Login | `/login` | Inicia sesión y guarda el token JWT |
| Mis pedidos | `/mis-pedidos` | Pedidos del cliente, con estado y botón para completar el pago (requiere sesión) |
| Resultado del pago | `/payment/success/:orderId` (y `failure`, `pending`) | Verifica el pago en el backend y muestra el resultado y el motivo si se rechazó |
| Contacto | `/contact` | Datos de contacto, formulario y mapa |
| Sobre LD Gráfica | `/about` | Información de la empresa |
| Admin de pedidos | `/admin` | Estado de cada pedido, datos de entrega, medio de pago, archivo del cliente e impresión del ticket |
| Admin de productos | `/admin/productos` | Alta, edición y baja con foto (Cloudinary), medidas con precio, precio por m² y textos de la página del producto |
| Admin de usuarios | `/admin/usuarios` | Alta, edición y baja de usuarios |

Las páginas de admin están protegidas con `ProtectedRoute` (solo rol admin). La seguridad real está en el backend: aunque alguien saltee el frontend, la API responde 401/403.

## Cómo se compra

1. El cliente elige medida, cantidad y (opcional) sube su archivo, y agrega al carrito.
2. "Finalizar compra": si no inició sesión, se le pide que entre o se registre.
3. Completa los datos de envío (envío a domicilio o retiro en el local).
4. El backend guarda el pedido, valida stock y precios, y crea la orden de pago en Mercado Pago.
5. El cliente paga en Mercado Pago y vuelve a `/payment/success/:orderId`, que verifica el pago.

## Tecnologías utilizadas

- **React 19** con **Vite** — interfaz y entorno de desarrollo
- **React Router** — navegación entre páginas y rutas protegidas
- **Axios** — peticiones al backend (con interceptor que agrega el token JWT)
- **Context API** — carrito (`OrderProvider`) y sesión (`UserProvider`)
- **React Hook Form** — formularios y validaciones
- **SweetAlert2** — mensajes de éxito, error y confirmación, y formulario de envío
- **Font Awesome** — íconos
- **CSS propio** — estilos, sin Bootstrap

## Cómo correrlo

Hace falta tener instalado [Node.js](https://nodejs.org/) y el backend andando (`ecommerce-backend`, puerto 3000).

```bash
cd ecommerce-frontend
npm install
npm run dev
```

Opcional: crear un archivo `.env` con `VITE_API_BASE_URL=http://localhost:3000`. Si no está, la tienda usa esa misma dirección.

Abrir `http://localhost:5173`.

## Estructura de carpetas

```
src/
├── assets/         imágenes y videos
├── components/     piezas que se reutilizan (tarjeta de producto, carrito desplegable, formulario de usuario,
│                   formulario de envío, ticket para imprimir, filas de tablas, ProtectedRoute)
├── context/        carrito (OrderProvider) y sesión del usuario (UserProvider)
├── data/           categorías de la tienda, provincias, estados de Mercado Pago y textos por defecto de cada categoría
├── layout/         encabezado, pie de página y los marcos de la tienda y del admin
├── pages/          una carpeta por página (home, products, product-detail, auth, mis-pedidos, payment, admin, contact, about)
├── services/       llamadas al backend (api, product.service, user.service, order.service)
├── App.jsx         rutas de la aplicación
└── main.jsx        punto de entrada
```

## Autor

Tomás Dean
