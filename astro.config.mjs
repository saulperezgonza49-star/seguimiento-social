// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import netlify from '@astrojs/netlify';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
  adapter: netlify({
  devFeatures: { environmentVariables: false, images: true, edgeFunctions: false },
}),
});