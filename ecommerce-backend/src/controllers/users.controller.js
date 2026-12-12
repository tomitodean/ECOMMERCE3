import mongoose from "mongoose";
import User from "../models/User.model.js";
import Product from "../models/Product.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const SALT_ROUNDS = 10; // Número de rondas de sal para bcrypt
const MIN_PASSWORD = 4; // Largo mínimo de la contraseña (los usuarios de prueba usan "1234")

// ¿El usuario del token es el dueño de este id o es admin?
const puedeTocarUsuario = (req, id) => req.user?._id === id || req.user?.role === "admin";

// POST /api/users  → registro (público)
async function createUser(req, res) {
    try {
        const { name, email, password, birthDate, bornDate, province } = req.body ?? {};

        if (!password || password.length < MIN_PASSWORD) {
            return res.status(400).send({
                success: false,
                message: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`,
            });
        }

        // El rol NO se toma del body: cualquiera que se registra es "client".
        // Los admins se crean con el seed.js o los asciende otro admin.
        const newUser = new User({
            name,
            email,
            password: await bcrypt.hash(password, SALT_ROUNDS),
            birthDate: birthDate ?? bornDate,
            province,
            avatar: req.file?.path,
        });

        await newUser.save();

        const user = newUser.toObject();
        delete user.password;

        return res.status(201).send({
            success: true,
            message: "Usuario creado exitosamente",
            user,
        });
    } catch (error) {
        console.error("Error al crear el usuario:", error);

        if (error.code === 11000) {
            return res.status(400).send({ success: false, message: "Ese email ya está registrado" });
        }
        if (error.name === "ValidationError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al crear el usuario" });
    }
}

// POST /api/users/login  → devuelve token JWT
async function loginUser(req, res) {
    try {
        const { email, password } = req.body ?? {};
        if (!email || !password) {
            return res.status(400).send({
                success: false,
                message: "Email y contraseña son requeridos",
            });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });

        // Mismo mensaje si no existe el email o si la contraseña es incorrecta (no damos pistas)
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).send({ success: false, message: "Credenciales inválidas" });
        }

        // PAYLOAD: los datos que viajan dentro del token. Nunca la contraseña.
        const payload = {
            _id: user._id.toString(),
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "24h" });

        const userData = user.toObject();
        delete userData.password;

        return res.status(200).send({
            success: true,
            message: "Usuario logueado exitosamente",
            token,
            user: userData,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al loguear el usuario" });
    }
}

// GET /api/users  → todos los usuarios (solo admin)
async function getUsers(req, res) {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        return res.status(200).send({
            success: true,
            message: "Usuarios obtenidos correctamente",
            users,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al obtener los usuarios" });
    }
}

// GET /api/users/:id  → el propio usuario o un admin
async function getUserById(req, res) {
    try {
        const { id } = req.params;

        if (!puedeTocarUsuario(req, id)) {
            return res.status(403).send({
                success: false,
                message: "No tenés permiso para ver los datos de este usuario",
            });
        }

        const user = await User.findById(id).select("-password");
        if (!user) {
            return res.status(404).send({ success: false, message: "Usuario no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Usuario obtenido correctamente",
            user,
        });
    } catch (error) {
        console.log(error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del usuario no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al obtener el usuario" });
    }
}

// PUT /api/users/:id  → actualizar (con avatar opcional)
async function updateUser(req, res) {
    try {
        const { id } = req.params;

        if (!puedeTocarUsuario(req, id)) {
            return res.status(403).send({
                success: false,
                message: "No tenés permiso para modificar este usuario",
            });
        }

        const { name, email, password, birthDate, bornDate, province, role, avatar } = req.body ?? {};
        const cambios = { name, email, province, birthDate: birthDate ?? bornDate, avatar };

        // Si subieron una imagen, Cloudinary nos deja la URL en req.file.path
        if (req.file) cambios.avatar = req.file.path;

        // Si cambian la contraseña, la volvemos a hashear
        if (password) {
            if (password.length < MIN_PASSWORD) {
                return res.status(400).send({
                    success: false,
                    message: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`,
                });
            }
            cambios.password = await bcrypt.hash(password, SALT_ROUNDS);
        }

        // Solo un admin puede cambiar roles
        if (role && req.user.role === "admin") cambios.role = role;

        // Sacamos los campos que no vinieron, para no pisar datos con undefined
        Object.keys(cambios).forEach((k) => cambios[k] === undefined && delete cambios[k]);

        const user = await User.findByIdAndUpdate(id, cambios, {
            returnDocument: "after",
            runValidators: true,
        }).select("-password");

        if (!user) {
            return res.status(404).send({ success: false, message: "Usuario no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Usuario actualizado correctamente",
            user,
        });
    } catch (error) {
        console.log(error);
        if (error.code === 11000) {
            return res.status(400).send({ success: false, message: "Ese email ya está registrado" });
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al actualizar el usuario" });
    }
}

// DELETE /api/users/:id  → solo admin
async function deleteUser(req, res) {
    try {
        const { id } = req.params;

        if (req.user._id === id) {
            return res.status(400).send({
                success: false,
                message: "No podés eliminar tu propio usuario",
            });
        }

        const user = await User.findByIdAndDelete(id).select("-password");
        if (!user) {
            return res.status(404).send({ success: false, message: "Usuario no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Usuario eliminado correctamente",
            user,
        });
    } catch (error) {
        console.log(error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id del usuario no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al eliminar el usuario" });
    }
}

// ===========================================================
// FAVORITOS del usuario logueado (las rutas usan /me: el id sale del token)
// ===========================================================

// Devuelve los productos favoritos completos (con nombre, precio, foto...)
async function respuestaFavoritos(res, userId, status = 200) {
    const user = await User.findById(userId).populate("favoritos");
    if (!user) {
        return res.status(404).send({ success: false, message: "Usuario no encontrado" });
    }
    // Si un producto se borró, populate lo deja en null: lo saco de la lista
    const favoritos = user.favoritos.filter(Boolean);
    return res.status(status).send({ success: true, message: "Favoritos del usuario", favoritos });
}

// GET /api/users/me/favoritos
async function getFavoritos(req, res) {
    try {
        return await respuestaFavoritos(res, req.user._id);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al obtener los favoritos" });
    }
}

// POST /api/users/me/favoritos/:productId  → lo agrega
// $addToSet: si ya estaba, no lo repite
async function agregarFavorito(req, res) {
    try {
        const { productId } = req.params;
        if (!mongoose.isValidObjectId(productId) || !(await Product.exists({ _id: productId }))) {
            return res.status(404).send({ success: false, message: "Producto no encontrado" });
        }
        await User.updateOne({ _id: req.user._id }, { $addToSet: { favoritos: productId } });
        return await respuestaFavoritos(res, req.user._id, 201);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al agregar el favorito" });
    }
}

// DELETE /api/users/me/favoritos/:productId  → lo quita ($pull)
async function quitarFavorito(req, res) {
    try {
        const { productId } = req.params;
        if (mongoose.isValidObjectId(productId)) {
            await User.updateOne({ _id: req.user._id }, { $pull: { favoritos: productId } });
        }
        return await respuestaFavoritos(res, req.user._id);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al quitar el favorito" });
    }
}

// PUT /api/users/me/favoritos  Body: { ids: ["...", "..."] }
// Suma a la cuenta los favoritos que el cliente marcó ANTES de iniciar sesión
// (los tenía guardados en el navegador). No borra los que ya tenía.
async function sumarFavoritos(req, res) {
    try {
        const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
        const validos = ids.filter((id) => mongoose.isValidObjectId(id)).slice(0, 200);
        // Solo los que existen de verdad
        const existentes = await Product.find({ _id: { $in: validos } }).distinct("_id");
        if (existentes.length > 0) {
            await User.updateOne({ _id: req.user._id }, { $addToSet: { favoritos: { $each: existentes } } });
        }
        return await respuestaFavoritos(res, req.user._id);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Error al guardar los favoritos" });
    }
}

export {
    createUser,
    loginUser,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    getFavoritos,
    agregarFavorito,
    quitarFavorito,
    sumarFavoritos,
};
