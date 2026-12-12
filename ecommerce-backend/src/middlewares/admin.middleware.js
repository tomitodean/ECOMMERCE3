// Los middlewares ahora viven en auth.js. Este archivo queda solo para que
// no se rompa ningún import viejo; las rutas ya importan desde "./auth.js".
export { requireAdmin, requireAdmin as default } from "./auth.js";
