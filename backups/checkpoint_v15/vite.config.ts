import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.png',
          'apple-touch-icon.png',
          'og-image.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'RingSide GM — Simulador de Lucha Libre',
          short_name: 'RingSide GM',
          description:
            'Simulador estratégico de General Manager de lucha libre profesional. Dirige tu empresa, ficha estrellas y domina la audiencia.',
          lang: 'es',
          theme_color: '#0B0E14',
          background_color: '#0B0E14',
          display: 'standalone',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'landscape',
          start_url: './',
          scope: './',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\.(?:webp|png|jpg|jpeg|mp3|ogg|wav)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'ringside-runtime-assets-v1',
                expiration: {
                  maxEntries: 900,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative/base-relative URLs like
      // "src/assets/images/..." still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('/src/components/ui/icons')) {
              return 'vendor-icons';
            }
            if (id.includes('/src/i18n/es') || id.includes('/src/i18n/en')) {
              return 'i18n-dicts';
            }
            if (id.includes('/src/utils/saveManager')) {
              return 'save-manager';
            }
            if (id.includes('/src/data/wrestlers') || id.includes('/src/data/portraits')) {
              return 'data-roster';
            }
            if (id.includes('/src/data/')) {
              return 'data-world';
            }
            if (
              id.includes('/src/engine/livingUniverse') ||
              id.includes('/src/engine/careerEvents') ||
              id.includes('/src/engine/tournaments') ||
              id.includes('/src/engine/economyDepth') ||
              id.includes('/src/engine/managementDepth')
            ) {
              return 'engine-depth';
            }
            if (
              id.includes('/src/engine/rivalAI') ||
              id.includes('/src/engine/negotiations') ||
              id.includes('/src/engine/incomingOffers') ||
              id.includes('/src/engine/scoutingSystem') ||
              id.includes('/src/engine/factions') ||
              id.includes('/src/engine/storyArcs') ||
              id.includes('/src/engine/gmSystem')
            ) {
              return 'engine-world';
            }
            if (id.includes('/src/engine/')) {
              return 'engine-sim';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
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
