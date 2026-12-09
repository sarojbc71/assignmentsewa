// @ts-check
import { defineConfig } from 'astro/config';

// The preview on GitHub Pages lives under /assignmentsewa/, so its build sets BASE_PATH.
// The real site on assignmentsewa.com is built without it.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: 'https://assignmentsewa.com',
  base,
  // Write each page as a plain .html file, so the existing links keep working.
  build: { format: 'file' },
  trailingSlash: 'ignore',
});
