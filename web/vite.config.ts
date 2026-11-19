import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:8000" } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom", "@tanstack/react-query"],
          charts: ["recharts"],
          markdown: ["react-markdown", "remark-gfm"],
          radix: ["@radix-ui/react-dialog", "@radix-ui/react-select", "@radix-ui/react-popover",
            "@radix-ui/react-tooltip", "@radix-ui/react-tabs", "@radix-ui/react-slider", "@radix-ui/react-progress"],
        },
      },
    },
  },
});
