import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The API's CORS list and the password reset link both expect this port.
  server: { port: 5173, strictPort: true },
})
