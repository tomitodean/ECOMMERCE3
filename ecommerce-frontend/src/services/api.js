import axios from "axios";

// La dirección del backend sale del archivo .env (VITE_API_BASE_URL=http://localhost:3000).
// Si por algún motivo no está, usamos localhost:3000 igual.
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

// "api" es un axios ya configurado con la dirección de nuestro backend + "/api".
// Así en cada pedido escribimos solo el final: api.get("/products") → http://localhost:3000/api/products
const api = axios.create({
    baseURL: `${BASE_URL}/api`,
    // Si el backend no contesta en 25 segundos, se corta con error en vez de quedar esperando
    timeout: 25000,
});

// INTERCEPTOR: se ejecuta antes de CADA pedido que hagamos con "api".
// Si hay un token guardado (del login), lo agrega en el header con el formato "Bearer <token>",
// que es lo que espera el middleware verifyToken del backend.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// INTERCEPTOR DE RESPUESTAS: se ejecuta cuando vuelve CADA respuesta.
// Si el backend contesta 401 a un pedido que llevaba token, quiere decir que la sesión
// venció (el token dura 24 h) o que el token ya no sirve. Avisamos con un "evento" del
// navegador y el UserProvider cierra la sesión y le pide al cliente que entre de nuevo.
// El login no cuenta: ahí un 401 es "contraseña incorrecta", no sesión vencida.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const mandabaToken = Boolean(error.config?.headers?.Authorization);
        const esLogin = error.config?.url?.includes("/users/login");

        if (error.response?.status === 401 && mandabaToken && !esLogin) {
            window.dispatchEvent(new Event("sesion-vencida"));
        }

        // Igual devolvemos el error, para que cada pantalla haga lo suyo (ej: deshacer el corazón)
        return Promise.reject(error);
    }
);

// Convierte cualquier error de axios en un mensaje que entienda un CLIENTE.
// El detalle técnico queda en la consola (F12) para nosotros, no en la pantalla.
//   - El servidor respondió con un mensaje (ej: "Credenciales inválidas") → mostramos ese.
//   - No hubo respuesta (servidor caído, sin internet, CORS) → mensaje amable genérico.
export function mensajeDeError(error, porDefecto = "Ocurrió un problema. Intentá de nuevo.") {
    console.error("Detalle del error:", error);

    if (error?.code === "ECONNABORTED") {
        return "El servidor tardó demasiado en responder. Intentá de nuevo en unos minutos.";
    }

    if (!error?.response) {
        return "No pudimos conectarnos en este momento. Revisá tu conexión a internet e intentá de nuevo en unos minutos.";
    }

    if (error.response.status >= 500) {
        return "Tuvimos un problema de nuestro lado. Intentá de nuevo en unos minutos.";
    }

    return error.response.data?.message || porDefecto;
}

export default api;
