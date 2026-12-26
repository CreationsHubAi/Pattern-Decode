import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

// Builds the stand-alone preview (preview/) into preview-dist/: the real screens with sample data.
export default defineConfig({
  root: "preview",
  base: "./",
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@/api/base44Client", replacement: path.resolve("preview/mockClient.js") },
      { find: "@", replacement: path.resolve("src") },
    ],
  },
  build: {
    outDir: "../preview-dist",
    emptyOutDir: true,
    // Stable file names, so each republish replaces the same files.
    rollupOptions: {
      output: { entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" },
    },
  },
});
