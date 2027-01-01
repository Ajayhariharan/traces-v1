import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { tracesSheetsApiPlugin } from "./vite-sheets-plugin";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    tracesSheetsApiPlugin(),
    {
      name: "validate-production-login",
      apply: "build",
      configResolved({ env }) {
        // Direct CLI builds can receive redacted values for Netlify secrets.
        const url = env.VITE_SUPABASE_URL?.trim();
        const key = env.VITE_SUPABASE_ANON_KEY?.trim();
        const endpoint = env.VITE_TRACES_API_URL?.trim();
        if (!url || !key || [url, key, endpoint].some(value => value?.includes("*"))) {
          throw new Error("Missing or masked login configuration. Run the production build through Netlify Git deployment.");
        }
        // traces-api verifies the JWT before handling the login request.
        let claims;
        try {
          claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
        } catch {
          throw new Error("VITE_SUPABASE_ANON_KEY must be the project's public anon JWT.");
        }
        if (claims?.role !== "anon" || !claims.ref ||
            new URL(url).origin !== `https://${claims.ref}.supabase.co` ||
            (endpoint && new URL(endpoint).origin !== new URL(url).origin)) {
          throw new Error("Login configuration must use the same project URL and public anon JWT.");
        }
      },
    },
  ],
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
