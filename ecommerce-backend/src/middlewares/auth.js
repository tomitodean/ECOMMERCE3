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
        // (middlewares o controladores)
        req.user = payload;
        // Continuamos con la ejecución del siguiente middleware o controlador
        next();

    } catch (error) {
        // [401] Unauthorized: token inválido o vencido
        console.log(error);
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
