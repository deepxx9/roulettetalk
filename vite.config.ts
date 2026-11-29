import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/; set BASE_PATH there, '/' everywhere else
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'RouletteTalk',
        short_name: 'RouletteTalk',
        description: 'Pull the lever, get a speaking challenge, get better at talking.',
        theme_color: '#2a2420',
        background_color: '#8e8279',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        orientation: 'any',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Theme sound packs are cached on first use rather than precached.
        runtimeCaching: [
          {
            // speech engine runtime: large, fetched on first use, then works offline
            urlPattern: ({ url }) => url.pathname.endsWith('.wasm'),
            handler: 'CacheFirst',
            options: { cacheName: 'speech-runtime', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/themes/'),
            handler: 'CacheFirst',
            options: { cacheName: 'theme-assets', expiration: { maxEntries: 200 } },
          },
        ],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('@react-three')) return 'r3f';
          if (id.includes('pixi.js') || id.includes('@pixi')) return 'pixi';
        },
      },
    },
  },
  test: { environment: 'node' },
} as any);
