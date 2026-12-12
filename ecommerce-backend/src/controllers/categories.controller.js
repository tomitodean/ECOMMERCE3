import Category from "../models/Category.model.js";

// GET /api/categories  (público)
async function getCategories(req, res) {
    try {
        const categories = await Category.find().sort({ name: 1 });
        return res.status(200).send({
            success: true,
            message: "Categorías obtenidas correctamente",
            categories,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ success: false, message: "Error al obtener las categorías" });
    }
}

// POST /api/categories  (admin)
async function createCategory(req, res) {
    try {
        const category = await Category.create({ name: req.body?.name });
        return res.status(201).send({
            success: true,
            message: "Categoría creada correctamente",
            category,
        });
    } catch (error) {
        console.error(error);
        if (error.code === 11000) {
            return res.status(400).send({ success: false, message: "Esa categoría ya existe" });
        }
        if (error.name === "ValidationError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al crear la categoría" });
    }
}

// PUT /api/categories/:id  (admin) — opcional en la consigna
async function updateCategory(req, res) {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { name: req.body?.name },
            { returnDocument: "after", runValidators: true }
        );
        if (!category) {
            return res.status(404).send({ success: false, message: "Categoría no encontrada" });
        }
        return res.status(200).send({
            success: true,
            message: "Categoría actualizada correctamente",
            category,
        });
    } catch (error) {
        console.error(error);
        if (error.code === 11000) {
            return res.status(400).send({ success: false, message: "Esa categoría ya existe" });
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).send({ success: false, message: error.message });
        }
        return res.status(500).send({ success: false, message: "Error al actualizar la categoría" });
    }
}

// DELETE /api/categories/:id  (admin) — opcional en la consigna
async function deleteCategory(req, res) {
    try {
        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) {
            return res.status(404).send({ success: false, message: "Categoría no encontrada" });
        }
        return res.status(200).send({
            success: true,
            message: "Categoría eliminada correctamente",
            category,
        });
    } catch (error) {
        console.error(error);
        if (error.name === "CastError") {
            return res.status(400).send({ success: false, message: "El id de la categoría no es válido" });
        }
        return res.status(500).send({ success: false, message: "Error al eliminar la categoría" });
    }
}

export { getCategories, createCategory, updateCategory, deleteCategory };
