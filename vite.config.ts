import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"


// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 3000,
  },
  build: {
    target: 'es2022',
    minify: 'terser',
    terserOptions: { compress: { passes: 2 } },
    cssMinify: 'lightningcss',
    // Modern browsers only: no modulepreload polyfill in the entry chunk.
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        // Only pin the always-needed vendors. Pinning framer-motion or
        // lucide-react into manual chunks forced their full weight (incl.
        // below-fold-only code) into the initial preload and defeated
        // LazyMotion tree-shaking; Rollup now splits them per route/section.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react/')) return 'vendor-icons';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
