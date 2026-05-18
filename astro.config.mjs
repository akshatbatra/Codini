// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

import react from "@astrojs/react";
import netlify from "@astrojs/netlify";
import starlight from "@astrojs/starlight";

export default defineConfig({
  output: "server",
  adapter: netlify({
    imageCDN: true,
  }),
  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [
    react(),
    starlight({
      title: "Docs",
      social: [],
      sidebar: [],
    }),
  ],
});
