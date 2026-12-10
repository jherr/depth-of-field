import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  // Relative asset paths: the build works at any URL (GitHub Pages under any
  // repo name, a custom domain, or a subfolder) without changing this file.
  base: "./",
  plugins: [react()],
});
