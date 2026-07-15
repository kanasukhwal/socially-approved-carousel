import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      "/videos": "https://socially-approved-carousel12.onrender.com/videos",
      "/like": "https://socially-approved-carousel12.onrender.com/like",
      "/share": "https://socially-approved-carousel12.onrender.com/share",
      "/comment": "https://socially-approved-carousel12.onrender.com/comment",
    },
  },
});
