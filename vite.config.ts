import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // High-resolution captures and uncompressed exports are never imported.
  // Do not rescan them or reload an active flight during an offline render.
  server: { watch: { ignored: ['**/.playwright-cli/**', '**/output/playwright/**', '**/assets/source/exports/**'] } },
  build: {
    target: 'es2022',
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
    chunkSizeWarningLimit: 850,
  },
});
