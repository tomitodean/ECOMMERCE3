// Middleware de autenticación y autorización.
// Vamos a tener 2 funcionalidades principales:
// 1. Verificar que el usuario esté autenticado mediante el token JWT
// 2. Permitir el acceso a rutas de mayor privilegio solo si el usuario tiene los roles necesarios
import jwt from "jsonwebtoken";

function authenticate(req, res, next) {

    const SECRET = process.env.JWT_SECRET;

    // Ex: Authorization: "Bearer d90asd890as8d9sa908d"
    // Nuestro frontend manda "Bearer <token>": si viene así, nos quedamos solo con el token.
    // Si viene el token solo (sin "Bearer"), también funciona.
    const authorization = req.headers?.authorization;
    const token = authorization?.startsWith("Bearer ") ? authorization.split(" ")[1] : authorization;

    if (!token) {
        // [401] Unauthorized: no token provided
        return res.status(401).send({
            success: false,
            message: "Token no proporcionado",
        });
    }

    try {
        // Verificamos el token y obtenemos el payload
        const payload = jwt.verify(token, SECRET);
        // Guardamos el payload en req.user para que esté disponible en las siguientes funciones
        // (middlewares o controladores).
        // El login guarda el id como "id", pero los controllers usan "req.user._id"
        // (como Mongo). Dejo los dos nombres para que funcionen en todos lados.
        req.user = { ...payload, _id: payload._id ?? payload.id };
        // Continuamos con la ejecución del siguiente middleware o controlador
        next();

    } catch (error) {
        // [401] Unauthorized: token vencido o inválido.
        // El token dura 24 h (ver login en users.controller). Cuando vence, jwt.verify tira
        // "TokenExpiredError". Lo separamos para que el frontend sepa que tiene que
        // pedirle al cliente que vuelva a iniciar sesión.
        if (error.name === "TokenExpiredError") {
            // Un aviso corto alcanza: no hace falta imprimir todo el error en la terminal
            console.log(`Sesión vencida (venció el ${error.expiredAt.toLocaleString("es-AR")})`);
            return res.status(401).send({
                success: false,
                expired: true,
                message: "Tu sesión venció. Iniciá sesión de nuevo.",
            });
        }

        console.log("Token inválido:", error.message);
        return res.status(401).send({
            success: false,
            message: "Token inválido",
        });
    }
}

// Siempre va DESPUÉS de authenticate, porque usa req.user que guarda ese middleware
function isAdmin(req, res, next) {

    if (req.user?.role !== "admin") {
        // [403] Forbidden: está logueado, pero no tiene permiso
        return res.status(403).send({
            success: false,
            message: "Acceso denegado: no tenés los privilegios de administrador",
        });
    }

    next();
}

// Nombres viejos, para que no se rompa ningún import anterior
const verifyToken = authenticate;
const requireAdmin = isAdmin;

export { authenticate, isAdmin, verifyToken, requireAdmin };
export default authenticate;
