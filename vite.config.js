import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 使用相对 base，仓库名任意，都能部署到 GitHub Pages 的子路径。
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 900,
  },
  server: {
    port: 5173,
  },
});
