import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [],
        manifest: {
          id: '/',
          name: 'Vendora',
          short_name: 'Vendora',
          description:
            'Discover verified independent sellers across fashion, electronics, and artisanal goods with instant seller-grouped WhatsApp direct checkout on Vendora.',
          theme_color: '#1c1917',
          background_color: '#fafaf9',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: isProd ? ['**/*.{js,css,html,ico,png,svg,woff,woff2}'] : [],
          globIgnores: ['**/assets/aistudio/**'],
          navigateFallback: isProd ? '/index.html' : null,
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/uploads\//,
            /^\/auth\/callback/,
            /^\/manifest\.webmanifest$/,
            /^\/_aistudio-iframe\.js/,
            /^\/__aistudio_internal_control_plane\//,
            /^\/warmup\.html$/,
          ],
          runtimeCaching: [
            {
              // Never cache AI Studio preview bridge or control plane endpoints
              urlPattern: /^https?:\/\/[^/]+\/(?:_aistudio-iframe\.js|__aistudio_internal_control_plane\/|warmup\.html).*/i,
              handler: 'NetworkOnly',
            },
            {
              // Never cache dynamic marketplace APIs (products, vendors, ads, auth, admin)
              urlPattern: /^https?:\/\/[^/]+\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              // Never intercept or cache OAuth callback routes
              urlPattern: /^https?:\/\/[^/]+\/auth\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              // Never cache Google Sign-In scripts or token requests
              urlPattern: /^https:\/\/accounts\.google\.com\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // NetworkFirst for product/ad/brand images so deleted or replaced assets update immediately online
              urlPattern: /^https?:\/\/[^/]+\/(?:uploads|assets)\/.*\.(?:png|jpg|jpeg|webp|gif|svg)$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'vendora-media-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'classic',
          suppressWarnings: true,
        },
      }),
      {
        name: 'strip-redundant-pwa-dev-hmr-script',
        apply: 'serve',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return html.replace(
              /<script id="vite-plugin-pwa:register-dev-sw"[^>]*>[\s\S]*?<\/script>\s*/g,
              ''
            );
          },
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
