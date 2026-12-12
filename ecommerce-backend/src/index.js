// 1. Cargamos las variables de entorno PRIMERO.
// Con ES Modules los "import" se ejecutan antes que el resto del código,
// por eso se usa "dotenv/config" como primer import (y no dotenv.config() más abajo).
import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { cancelarPedidosAbandonados } from "./controllers/orders.controller.js";

const PORT = process.env.PORT || 3000;

// 2. Primero conectamos a la base y, cuando resuelve, levantamos el servidor.
// Si la conexión falla, connectDB cierra el proceso con process.exit(1).
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server funcionando en http://localhost:${PORT}`);
    });

    // 3. Cada 1 hora cancelamos los pedidos que quedaron "pendientes" más de 3 días
    //    (gente que tocó "Pagar" y nunca pagó). También una vez al arrancar.
    cancelarPedidosAbandonados();
    setInterval(cancelarPedidosAbandonados, 60 * 60 * 1000);
});
