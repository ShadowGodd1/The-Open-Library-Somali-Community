import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Vite config for the OLSC web app. See docs/ARCHITECTURE.md for the system map.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: process.env.OLSC_DEV_HOST || "127.0.0.1",
    port: Number(process.env.PORT || 5173),
    strictPort: true,
    // Build output, local databases, release bundles and the large mirrored archive
    // are not application source. Watching them causes noisy reloads and on Windows
    // can crash the dev server while `pnpm build` rewrites dist/.
    watch: {
      ignored: ["**/dist/**", "**/data/**", "**/publish/**", "**/public/archive/**"],
    },
    proxy: {
      "/api": {
        target: process.env.OLSC_API_URL || "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
