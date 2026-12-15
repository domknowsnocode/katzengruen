import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/katzengruen/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Katzengrün',
        short_name: 'Katzengrün',
        description: 'Katzensichere Pflanzen, Raum-Makeover und DIY',
        lang: 'de',
        theme_color: '#2f5d50',
        background_color: '#f6f3ec',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,jpg,png,webp}'],
        // Pflanzenfotos (~8 MB) nicht vorab laden – sonst wartet jedes Update auf den kompletten Download
        globIgnores: ['**/bilder/pflanzen/**', '**/_*.html'],
        maximumFileSizeToCacheInBytes: 6_000_000,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/bilder/pflanzen/'),
            handler: 'CacheFirst',
            options: { cacheName: 'pflanzenfotos', expiration: { maxEntries: 200 } },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
