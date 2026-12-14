import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The backend allows requests from this exact address (CLIENT_URL in backend/.env).
  server: { port: 5173, strictPort: true },
});
