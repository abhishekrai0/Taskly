// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export default defineConfig({
  site: isProd ? 'https://taskly.app' : 'http://localhost:4321',
  output: 'server',

  security: {
    checkOrigin: true,
  },

  server: {
    host: true,
    port: 4321,
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        external: ['better-sqlite3'],
      },
    },
  },

  integrations: [sitemap()],

  adapter: node({
    mode: 'standalone',
  }),
});
