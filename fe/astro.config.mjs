import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

export default defineConfig({
  output: 'server',
  
  adapter: node({ mode: 'standalone' }),

  vite: {
      plugins: [tailwindcss()],
      server: {
          proxy: {
              '/api': { target: 'http://localhost:3431', changeOrigin: true },
              '/auth': { target: 'http://localhost:3431', changeOrigin: true },
          },
      },
	},

  integrations: [react()],
});