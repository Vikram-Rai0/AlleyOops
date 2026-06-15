import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  esbuild: {
    drop: ["console", "debugger"],
  },

  plugins: [
    react({ fastRefresh: true }),
    VitePWA({
      registerType: "autoUpdate",
      strategies: "injectManifest",
      srcDir: "public",
      filename: "sw.js",
      manifest: false,
      injectRegister: null,
      devOptions: { enabled: false },
    }),
  ],

  build: {
    target: "es2020",
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 800,
    minify: "esbuild",

    rollupOptions: {
      output: {
        chunkFileNames: "assets/js/[name]-[hash].js",
        entryFileNames: "assets/js/[name]-[hash].js",
        assetFileNames: (assetInfo) => {
          const ext = assetInfo.name?.split(".").pop() ?? "";
          if (/png|jpe?g|webp|avif|gif|svg/.test(ext)) return "assets/img/[name]-[hash].[ext]";
          if (/woff2?|ttf|eot/.test(ext)) return "assets/fonts/[name]-[hash].[ext]";
          if (ext === "css") return "assets/css/[name]-[hash].[ext]";
          return "assets/[ext]/[name]-[hash].[ext]";
        },
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/") ||
            id.includes("node_modules/react-is/")
          ) return "vendor-react";

          if (
            id.includes("node_modules/react-router-dom/") ||
            id.includes("node_modules/react-router/") ||
            id.includes("node_modules/@remix-run/")
          ) return "vendor-router";

          if (
            id.includes("node_modules/@tanstack/") ||
            id.includes("node_modules/axios/")
          ) return "vendor-query";

          if (
            id.includes("node_modules/framer-motion/") ||
            id.includes("node_modules/motion-dom/") ||
            id.includes("node_modules/motion/")
          ) return "vendor-motion";

          if (
            id.includes("node_modules/react-hook-form/") ||
            id.includes("node_modules/@hookform/") ||
            id.includes("node_modules/zod/")
          ) return "vendor-forms";

          if (id.includes("node_modules/recharts/")) return "vendor-charts";

          if (
            id.includes("node_modules/socket.io-client/") ||
            id.includes("node_modules/engine.io-client/")
          ) return "vendor-socket";

          if (id.includes("node_modules/date-fns/")) return "vendor-dates";

          if (
            id.includes("node_modules/lucide-react/") ||
            id.includes("node_modules/react-icons/")
          ) return "vendor-icons";

          if (id.includes("node_modules/react-hot-toast/")) return "vendor-toast";

          if (
            id.includes("node_modules/dompurify/") ||
            id.includes("node_modules/validator/")
          ) return "vendor-utils";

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