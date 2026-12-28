/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/api": "http://localhost:8080" },
  },
  // Tests run against the demo data, the same way the app does with VITE_USE_MOCKS=true
  test: { environment: "jsdom", setupFiles: "./src/test-setup.ts", env: { VITE_USE_MOCKS: "true" } },
});