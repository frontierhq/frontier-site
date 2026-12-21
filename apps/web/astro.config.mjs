// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import { redirects, sitemap } from './scripts/seo.mjs'

const site = 'https://frontierhq.com'

// https://astro.build/config
export default defineConfig({
  site,
  redirects,
  integrations: [sitemap(site)],
  vite: {
    plugins: [tailwindcss()],
  },
})
