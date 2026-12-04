import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendTarget = env.VITE_BACKEND_URL || "http://localhost:5050";

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (id.includes("jspdf")) return "vendor-jspdf";
            if (id.includes("html2canvas")) return "vendor-html2canvas";
            if (id.includes("recharts")) return "vendor-charts";
            if (id.includes("framer-motion")) return "vendor-motion";
            if (id.includes("docx")) return "vendor-docx";
            if (id.includes("@dnd-kit")) return "vendor-dnd";
            if (id.includes("react-router") || id.includes("react-dom") || id.includes("/react/")) return "vendor-react";
            if (id.includes("@radix-ui") || id.includes("lucide-react") || id.includes("sonner")) return "vendor-ui";
          }
        }
      }
    },
    server: {
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true
        }
      }
    }
  };
});
