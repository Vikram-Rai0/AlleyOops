import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react({ fastRefresh: true }),

    VitePWA({
      registerType: "autoUpdate",
      strategies: "injectManifest",
      srcDir: "public",
      filename: "sw.js",
      manifest: false,
      injectRegister: null,
      devOptions: {
        enabled: false,
      },
    }),
  ],

  build: {
    target: "es2020",
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 800,

    // Switch from terser → esbuild for 3–5× faster builds.
    // Terser's extra compression (~2–5% smaller) is not worth the
    // build time penalty for a project this size. Drop console/debugger
    // statements are handled via esbuild's drop option below.
    minify: "esbuild",
    esbuild: {
      drop: ["console", "debugger"],
    },

    // Vite 8: rollupOptions is now rolldownOptions.
    // The object form of manualChunks is no longer supported —
    // function form required so Rolldown can tree-shake properly.
   // vite.config.js — replace rolldownOptions with rollupOptions
rollupOptions: {
  output: {
    chunkFileNames:  "assets/js/[name]-[hash].js",
    entryFileNames:  "assets/js/[name]-[hash].js",
    assetFileNames: (assetInfo) => {
      const ext = assetInfo.name?.split(".").pop() ?? "";
      if (/png|jpe?g|webp|avif|gif|svg/.test(ext)) return "assets/img/[name]-[hash].[ext]";
      if (/woff2?|ttf|eot/.test(ext))              return "assets/fonts/[name]-[hash].[ext]";
      if (ext === "css")                            return "assets/css/[name]-[hash].[ext]";
      return "assets/[ext]/[name]-[hash].[ext]";
    },
    manualChunks(id) {
      if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) return "vendor-react";
      if (id.includes("node_modules/react-router-dom/") || id.includes("node_modules/react-router/")) return "vendor-router";
      if (id.includes("node_modules/@tanstack/") || id.includes("node_modules/axios/")) return "vendor-query";
      if (id.includes("node_modules/framer-motion/")) return "vendor-motion";
      if (id.includes("node_modules/react-hook-form/") || id.includes("node_modules/@hookform/") || id.includes("node_modules/zod/")) return "vendor-forms";
      if (id.includes("node_modules/recharts/")) return "vendor-charts";
      if (id.includes("node_modules/socket.io-client/") || id.includes("node_modules/engine.io-client/")) return "vendor-socket";
      if (id.includes("node_modules/date-fns/")) return "vendor-dates";
      if (id.includes("node_modules/lucide-react/")) return "vendor-icons";
      if (id.includes("node_modules/")) return "vendor-misc";
    },
  },
},
  },

  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on("proxyRes", (proxyRes) => {
            const cookies = proxyRes.headers["set-cookie"];
            if (cookies) {
              proxyRes.headers["set-cookie"] = cookies.map((cookie) =>
                cookie
                  .replace(/;\s*Secure/gi, "")
                  .replace(/;\s*Domain=[^;]*/gi, "")
                  .replace(/;\s*SameSite=None/gi, "; SameSite=Lax"),
              );
            }
          });
        },
      },
      "/socket.io": {
        target: "http://localhost:5000",
        changeOrigin: true,
        secure: false,
        ws: true,
        configure: (proxy) => {
          proxy.on("proxyRes", (proxyRes) => {
            const cookies = proxyRes.headers["set-cookie"];
            if (cookies) {
              proxyRes.headers["set-cookie"] = cookies.map((cookie) =>
                cookie
                  .replace(/;\s*Secure/gi, "")
                  .replace(/;\s*Domain=[^;]*/gi, "")
                  .replace(/;\s*SameSite=None/gi, "; SameSite=Lax"),
              );
            }
          });
        },
      },
    },
  },
});