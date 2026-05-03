import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "ui-dist"
  },
  server: {
    port: 5173
  }
});
