import api from "./api.js"
import { adaptarProducto } from "./product.service.jsx"

// Favoritos del usuario logueado (se guardan en MongoDB, en el usuario).
// El token lo agrega solo el interceptor de api.js. Todas devuelven la lista
// completa de productos favoritos, ya "traducidos" al formato de los componentes.

const lista = (response) => response.data.favoritos.map(adaptarProducto)

// GET /api/users/me/favoritos
export async function getFavoritos() {
  return lista(await api.get("/users/me/favoritos"))
}

// POST /api/users/me/favoritos/:productId
export async function agregarFavorito(productId) {
  return lista(await api.post(`/users/me/favoritos/${productId}`))
}

// DELETE /api/users/me/favoritos/:productId
export async function quitarFavorito(productId) {
  return lista(await api.delete(`/users/me/favoritos/${productId}`))
}

// PUT /api/users/me/favoritos  → suma los que marcó antes de iniciar sesión
export async function sumarFavoritos(ids) {
  return lista(await api.put("/users/me/favoritos", { ids }))
}
