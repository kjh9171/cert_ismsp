import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Docker 환경에서는 nginx가 /api를 backend:4000으로 프록시한다.
// 로컬 개발(npm run dev) 시에는 backend를 호스트에서 실행한 뒤 사용한다.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
