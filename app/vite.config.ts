import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Served from GitHub Pages at /<repo>/ — base must match the repo name.
const BASE = process.env.VITE_BASE_PATH ?? '/vocab-exam-app/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // never auto-reload mid-session (master-prompt §9)
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'แอปคำศัพท์เตรียมสอบ',
        short_name: 'VocabExam',
        description: 'ท่องศัพท์เตรียมสอบ SAT, IELTS, TOEFL iBT, CU-AAT และ TBAT พร้อมระบบรากศัพท์',
        theme_color: '#F7F4EC',
        background_color: '#F7F4EC',
        display: 'standalone',
        orientation: 'portrait',
        start_url: BASE,
        scope: BASE,
        lang: 'th',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the app shell + bundled word/root content so review works
        // fully offline from the very first visit (master-prompt §9, §10).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/'),
            handler: 'CacheFirst',
            options: { cacheName: 'vocab-content', expiration: { maxEntries: 20 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
});
