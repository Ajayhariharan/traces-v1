import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { tracesSheetsApiPlugin } from "./vite-sheets-plugin";

export default defineConfig({
  plugins: [react(), tailwindcss(), tracesSheetsApiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "three-vendor": ["three"],
          "motion-vendor": ["gsap", "lenis"],
          "react-vendor": ["react", "react-dom"],
        },
      },
    },
  },
  server: {
    port: 5173,
    open: false,
    allowedHosts: true,
  },
});
