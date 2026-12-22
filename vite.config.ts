import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// "demo" mode builds one self-contained HTML file with sample data, for previews without a database.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "demo" ? [viteSingleFile()] : [])],
  build: { outDir: mode === "demo" ? "dist-demo" : "dist", assetsInlineLimit: mode === "demo" ? 1e8 : 4096 },
}));
