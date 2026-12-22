import { defineConfig } from "vite";
export default defineConfig({
  build: {
    // Keep old playtest bookmarks working on Pages and offline.
    rolldownOptions: { input: ["index.html", "city.html"] },
  },
});
