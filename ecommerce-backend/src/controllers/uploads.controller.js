// POST /api/uploads/archivo  (usuario logueado)
// El cliente sube su diseño desde la página del producto. Multer + Cloudinary ya lo
// subieron antes de llegar acá (uploadArchivo): solo devuelvo la URL y el nombre.
// Esa URL viaja con el producto en el carrito y queda guardada en el pedido.
function subirArchivo(req, res) {
    if (!req.file) {
        return res.status(400).send({ success: false, message: "No llegó ningún archivo" });
    }

    return res.status(201).send({
        success: true,
        message: "Archivo subido correctamente",
        archivo: {
            url: req.file.path, // URL pública de Cloudinary
            nombre: req.file.originalname, // el nombre que tenía en la compu del cliente
        },
    });
}

export { subirArchivo };
