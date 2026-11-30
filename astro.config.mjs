// astro.config.mjs
import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import netlify from '@astrojs/netlify';

export default defineConfig({
  site: 'https://nexonomic.com',
  // Páginas pre-generadas en el build (el contenido se lee del repo en build).
  // Solo /api/* y /keystatic corren en el servidor (prerender = false).
  output: 'static',
  adapter: netlify(),
  integrations: [
    tailwind(),
    react(), // requerido por el panel de Keystatic
    sitemap({
      filter: (page) => !page.includes('/keystatic') && !page.includes('/api/'),
    }),
    keystatic()
  ],
});
