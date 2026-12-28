import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  build: {
    rollupOptions: {
      // Sitio, agenda del diagnóstico y retorno de Mercado Pago
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        agendar: resolve(import.meta.dirname, 'agendar/index.html'),
        gracias: resolve(import.meta.dirname, 'agendar/gracias/index.html'),
      },
      // React y lucide se cargan desde esm.sh (ver import map en index.html): el bundle queda chico y versionable como texto.
      external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'lucide-react'],
    },
  },
});
