import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev-mode proxy target — set VITE_BACKEND_PORT=8080 if running backend directly,
// or leave unset to hit the docker-compose exposed port (8081).
const backendPort = process.env.VITE_BACKEND_PORT ?? "8081";
const backendHttp = `http://localhost:${backendPort}`;
const backendWs   = `ws://localhost:${backendPort}`;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // All /api/* → Spring Boot REST
      "/api": {
        target: backendHttp,
        changeOrigin: true,
      },
      // All /ws/* → Spring Boot WebSocket
      // changeOrigin rewrites the Host header; the WS Origin is handled by
      // setAllowedOrigins on the backend (localhost:3000 is already listed).
      "/ws": {
        target: backendWs,
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
