import mongoose from "mongoose";
import dns from "dns";

// Usamos los DNS de Google para que el "mongodb+srv://" de Atlas se resuelva bien
// en redes que bloquean ese tipo de consultas (lo tenías en index.js, lo dejamos acá).
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Conecta a MongoDB Atlas usando la variable de entorno MONGODB_URI.
// Si no puede conectarse, cierra el proceso: sin base de datos el servidor no tiene sentido.
export async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Conexión a MongoDB exitosa");
    } catch (error) {
        console.error("Error al conectar a MongoDB:", error.message);
        process.exit(1);
    }
}

export default connectDB;
