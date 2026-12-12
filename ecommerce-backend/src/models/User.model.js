import mongoose from "mongoose";
const { Schema, model } = mongoose;

const userSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 50,
        },

        email: {
            type: String,
            required: true,
            maxlength: 100,
            trim: true,
            unique: true, // No se pueden repetir los correos
            lowercase: true,
            match: [/^[\w-.]+@([\w-]+\.)+[\w-]{2,}$/, "Por favor ingresa un email válido"],
        },

        // Acá se guarda el HASH de bcrypt (60 caracteres), nunca la contraseña en texto plano.
        // El largo mínimo de la contraseña que escribe el usuario se valida en el controller.
        password: {
            type: String,
            required: true,
        },

        // La consigna pide que el rol solo pueda ser 'admin' o 'client'
        role: {
            type: String,
            enum: ["admin", "client"],
            default: "client",
        },

        avatar: {
            type: String, // URL pública de Cloudinary
            trim: true,
        },

        birthDate: {
            type: Date,
            validate: {
                validator: function (fecha) {
                    if (!fecha) return true; // Es opcional
                    return fecha < new Date();
                },
                message: "La fecha de nacimiento debe ser una fecha válida en el pasado",
            },
        },

        province: {
            type: String,
            trim: true,
        },

        // Productos que el cliente marcó con el corazón (ids de Product)
        favoritos: {
            type: [{ type: Schema.Types.ObjectId, ref: "Product" }],
            default: [],
        },
    },
    {
        timestamps: true, // Agrega createdAt y updatedAt automáticamente
        versionKey: false,
    }
);

const User = model("User", userSchema);
export default User;
