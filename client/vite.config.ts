import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icons/*.svg', 'icons/*.png'],
      manifest: {
        name: 'AyurScan — Ayurvedic Food & Body Guide',
        short_name: 'AyurScan',
        description:
          'Scan Indian meals, identify heating/cooling virya, balance doshas, and prevent Viruddha Ahara food clashes.',
        start_url: './',
        scope: './',
        theme_color: '#17332A',
        background_color: '#F6F1E9',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: './icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: './icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: './icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: './icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        cacheId: 'ayurscan-pwa-v10',
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/ayurscan\/api\//,
          /^\/images\//,
          /^\/ayurscan\/images\//,
          /^\/downloads\//,
          /^\/ayurscan\/downloads\//
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/api/foods') ||
              url.pathname.startsWith('/ayurscan/api/foods'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'ayurscan-foods-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 // 24 hours
              }
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
      '/ayurscan/api': 'http://localhost:8787',
      '/images': 'http://localhost:8787',
      '/ayurscan/images': 'http://localhost:8787'
    }
  },
  build: {
    outDir: '../dist/client',
    emptyOutDir: true
  }
});
