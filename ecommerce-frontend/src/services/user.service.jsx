import api from "./api.js"

// Todas las funciones usan NUESTRO backend (Express + MongoDB) a través de "api",
// que agrega solo el token del login en cada pedido.
//
// El backend guarda los usuarios con nombres en inglés (name, email, birthDate, province, _id)
// y los componentes (UserForm, UserRow) usan nombres en español (NombreApellido, Email...).
// Estas dos funciones "traducen" en un sentido y en el otro.

// Backend → componentes
function adaptarUsuario(u) {
  return {
    ...u,
    id: u._id,
    NombreApellido: u.name,
    Email: u.email,
    FechaNacimiento: u.birthDate,
    Provincia: u.province,
    Rol: u.role,
  }
}

// Formulario → backend. Solo manda lo que vino (al editar, la contraseña puede no venir).
function armarDatosUsuario(datos) {
  const body = {
    name: datos.NombreApellido,
    email: datos.Email,
    birthDate: datos.FechaNacimiento,
    province: datos.Provincia,
    password: datos.password,
  }
  Object.keys(body).forEach((k) => (body[k] === undefined || body[k] === "") && delete body[k])
  return body
}

// Trae todos los usuarios -> GET /api/users (solo admin)
// El backend responde { success, message, users }
export async function getUsers() {
  const response = await api.get("/users")
  return response.data.users.map(adaptarUsuario)
}

// Crea un usuario nuevo -> POST /api/users
// El rol NO se manda: el backend siempre crea usuarios "client".
export async function createUser(datos) {
  const response = await api.post("/users", armarDatosUsuario(datos))
  return adaptarUsuario(response.data.user)
}

// Modifica un usuario existente -> PUT /api/users/:id
export async function updateUser(id, datos) {
  const response = await api.put(`/users/${id}`, armarDatosUsuario(datos))
  return adaptarUsuario(response.data.user)
}

// Elimina un usuario -> DELETE /api/users/:id (solo admin)
export async function deleteUser(id) {
  const response = await api.delete(`/users/${id}`)
  return response.data.user
}

// Registra un usuario nuevo desde la página Register -> POST /api/users
export async function registerUser(datos) {
  return createUser(datos)
}

// Trae un usuario por su id -> GET /api/users/:id
// Un usuario solo puede ver sus propios datos (un admin puede ver los de cualquiera).
// Devuelve el usuario tal cual lo manda el backend (con nombres en inglés),
// porque así lo usan las páginas que ya llamaban a esta función.
export async function getUserById(id) {
  const response = await api.get(`/users/${id}`)
  return response.data.user
}
