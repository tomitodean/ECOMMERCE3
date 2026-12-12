// Crea los usuarios de prueba que pide la consigna.
// Uso: npm run seed
import "dotenv/config";
import bcrypt from "bcrypt";
import { connectDB } from "./src/config/db.js";
import User from "./src/models/User.model.js";

const usuarios = [
    { name: "Admin", email: "admin@admin.com", password: "1234", role: "admin" },
    { name: "Cliente", email: "cliente@cliente.com", password: "1234", role: "client" },
];

try {
    await connectDB();

    // Hasheamos las contraseñas antes de insertar (bcrypt compara texto plano contra hash)
    const usuariosHasheados = await Promise.all(
        usuarios.map(async (u) => ({ ...u, password: await bcrypt.hash(u.password, 10) }))
    );

    // Borramos solo estos dos emails por si el seed ya se corrió antes (el email es único)
    await User.deleteMany({ email: { $in: usuarios.map((u) => u.email) } });
    await User.insertMany(usuariosHasheados);

    console.log("Usuarios de prueba creados: admin@admin.com y cliente@cliente.com (contraseña 1234)");
    process.exit(0);
} catch (error) {
    console.error("Error en el seed:", error);
    process.exit(1);
}
