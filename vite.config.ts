import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // High-resolution captures and uncompressed exports are never imported.
  // Do not rescan them or reload an active flight during an offline render.
  server: { watch: { ignored: ['**/.playwright-cli/**', '**/output/playwright/**', '**/assets/source/exports/**'] } },
  build: {
    target: 'es2022',
    // Keep the exported ward plan cacheable across changes to the renderer.
    rollupOptions: { output: { manualChunks: {
      three: ['three'],
      districts: ['./src/districts.ts'],
    } } },
    chunkSizeWarningLimit: 850,
  },
});
