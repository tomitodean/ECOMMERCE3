# E-commerce LD Gráfica — Tomás Dean

Proyecto Integrador (bootcamp Full Stack, EducaciónIT) — tercera entrega.

```
ENTREGA 3/
├── ecommerce-backend/    ← API con Node.js, Express y MongoDB (puerto 3000)
└── ecommerce-frontend/   ← Tienda con React + Vite (puerto 5173)
```

## Cómo correrlo

Se necesitan **dos terminales**, una para cada parte.

**Backend**
```bash
cd ecommerce-backend
npm install
# crear el archivo .env (ver .env.example) con las claves de MongoDB, JWT, Cloudinary y MercadoPago
npm run seed      # crea los usuarios de prueba (solo la primera vez)
npm run dev
```

**Frontend**
```bash
cd ecommerce-frontend
npm install
# crear el archivo .env con: VITE_API_BASE_URL=http://localhost:3000
npm run dev
```

Abrir http://localhost:5173

## Usuarios de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| admin | admin@admin.com | 1234 |
| client | cliente@cliente.com | 1234 |

Más detalles de cada parte en `ecommerce-backend/README.md` y `ecommerce-frontend/README.md`.
