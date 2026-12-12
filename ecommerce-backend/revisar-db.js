// Revisa qué hay en la base de MongoDB que usa el backend (la del MONGODB_URI del .env).
// Uso: node revisar-db.js   (desde la carpeta ecommerce-backend)
// Solo lee: no cambia ni borra nada. Las contraseñas no se muestran.
import "dotenv/config";
import mongoose from "mongoose";
import dns from "dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

try {
    await mongoose.connect(process.env.MONGODB_URI);
    const db = mongoose.connection.db;
    console.log(`\nConectado a la base: "${db.databaseName}"\n`);

    const colecciones = await db.listCollections().toArray();
    for (const { name } of colecciones) {
        console.log(`- ${name}: ${await db.collection(name).countDocuments()} documentos`);
    }

    const usuarios = await db
        .collection("users")
        .find({}, { projection: { name: 1, email: 1, role: 1 } })
        .toArray();
    console.log(`\nUsuarios (${usuarios.length}):`);
    console.table(usuarios.map((u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role })));

    const productos = await db
        .collection("products")
        .find({}, { projection: { name: 1, category: 1, price: 1, stock: 1 } })
        .toArray();
    console.log(`\nProductos (${productos.length}):`);
    console.table(productos.map((p) => ({ name: p.name, category: p.category, price: p.price, stock: p.stock })));
} catch (error) {
    console.error("No se pudo conectar o leer la base:", error.message);
} finally {
    await mongoose.disconnect();
}
