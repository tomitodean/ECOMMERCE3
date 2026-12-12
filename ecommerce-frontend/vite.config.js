import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    // Deja abrir la tienda desde una dirección pública de ngrok (https://xxxx.ngrok-free.app).
    // MercadoPago solo redirige solo (auto_return) a direcciones públicas, no a localhost.
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app'],
  },
})
