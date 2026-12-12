// Cargamos el .env acá también: con ES Modules los imports se ejecutan antes que
// el resto del código, así que nos aseguramos de que las variables ya existan.
import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
