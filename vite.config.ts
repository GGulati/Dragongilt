import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rolldownOptions: {
      input: ["index.html", "city.html"],
      // Both pages share a bootstrap. Keep the index filename used by Pages verification.
      output: {
        chunkFileNames: (chunk) =>
          chunk.name === "main"
            ? "assets/index-[hash].js"
            : "assets/[name]-[hash].js",
      },
    },
  },
});
