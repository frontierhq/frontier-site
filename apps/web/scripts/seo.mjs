import { readFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { URL } from 'node:url'

/** @type {string} */
const redirectFile = readFileSync(
  new URL('../public/_redirects', import.meta.url),
  'utf8'
)

export const redirects = Object.fromEntries(
  redirectFile
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from, to, status] = line.split(/\s+/)
      if (!from.startsWith('/') || !to?.startsWith('/') || status !== '301!')
        throw new Error(`Invalid legacy redirect: ${line}`)
      return [from, to]
    })
)
const sitemapExclusions = new Set([
  ...Object.keys(redirects),
  '/services',
  '/thanks',
])

/** @param {string} site
 * @returns {import('astro').AstroIntegration}
 */
export function sitemap(site) {
  return {
    name: 'frontier-sitemap',
    hooks: {
      'astro:build:done': async ({ dir, pages }) => {
        const urls = pages
          .map(({ pathname }) => `/${pathname.replace(/^\/+|\/+$/g, '')}`)
          .filter(
            (path) =>
              !sitemapExclusions.has(path) && !path.startsWith('/blog/author/')
          )
          .sort()
          .map((path) => {
            const url = new URL(path === '/' ? path : `${path}/`, site)
            return `  <url><loc>${url.href.replaceAll('&', '&amp;')}</loc></url>`
          })
        await writeFile(
          new URL('sitemap.xml', dir),
          [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...urls,
            '</urlset>',
            '',
          ].join('\n')
        )
      },
    },
  }
}
