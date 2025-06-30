import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['react', 'react-dom', 'framer-motion', '@supabase/supabase-js']
  },
  server: {
    port: 3000,
    host: true,
    strictPort: false,
    open: false,
    hmr: {
      overlay: false // Disable error overlay that can cause crashes
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          animations: ['framer-motion'],
          icons: ['lucide-react'],
          maps: ['leaflet', 'react-leaflet'],
          supabase: ['@supabase/supabase-js']
        }
      }
    },
    sourcemap: false, // Disable sourcemaps in production to reduce bundle size
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true
      }
    },
    target: 'es2020', // Better browser support
    chunkSizeWarningLimit: 1000 // Increase chunk size warning limit
  },
  esbuild: {
    logOverride: { 'this-is-undefined-in-esm': 'silent' },
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    target: 'es2020'
  },
  define: {
    // Ensure process.env is available
    'process.env': process.env
  },
  resolve: {
    alias: {
      // Add path aliases for better imports
      '@': '/src'
    }
  }
});