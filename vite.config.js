import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    sourcemap: false,
    target: "es2020",
    reportCompressedSize: false,
    // One bundle of about 0.5 MB (about 170 KB sent compressed) is fine here.
    chunkSizeWarningLimit: 800,
    // Libraries ship "use client" lines meant for other frameworks; they're
    // harmless here, so keep them out of the build log.
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
