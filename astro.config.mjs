// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://assignmentsewa.com',
  // Write each page as a plain .html file, so the existing links keep working.
  build: { format: 'file' },
  trailingSlash: 'ignore',
});
