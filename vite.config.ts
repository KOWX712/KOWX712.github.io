import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const statsTarget = env.STATS_API_TARGET || "https://stats.kowx712.cc";

  return {
    base: "/",
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api/v1": {
          target: statsTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes("/node_modules/@lobehub/icons/") ||
              id.includes("/node_modules/lucide-react/") ||
              id.includes("/node_modules/lucide/") ||
              id.includes("/node_modules/simple-icons/") ||
              id.includes("/node_modules/morphicons/")
            ) {
              return "icons";
            }
          },
        },
      },
    },
  };
});
