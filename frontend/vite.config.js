import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_API_TARGET || "http://localhost:5000";

  return {
    server: {
      host: "0.0.0.0",
      port: 5173,
      proxy: {
        "/videos": {
          target,
          changeOrigin: true,
        },
        "/like": {
          target,
          changeOrigin: true,
        },
        "/share": {
          target,
          changeOrigin: true,
        },
        "/comment": {
          target,
          changeOrigin: true,
        },
      },
    },
  };
});
