import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/",
  build: {
    outDir: "docs",
    // 重建旧站时保留 docs/hsin/ 下的独立新站。
    emptyOutDir: false,
  },
  plugins: [react()],
});
