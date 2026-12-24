import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true }, // this address is registered in the server's CLIENT_URL
  build: { chunkSizeWarningLimit: 2000 },
});
