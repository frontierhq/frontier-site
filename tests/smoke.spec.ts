import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { test, expect } from '@playwright/test'

const blogPosts = readdirSync(
  resolve(__dirname, '../apps/web/src/content/blog')
)
  .filter((name) => name.endsWith('.md'))
  .map((name) => `/blog/${name.slice(0, -3)}`)

const legacyRoutes = readFileSync(
  resolve(__dirname, '../apps/web/public/_redirects'),
  'utf8'
)
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(/\s+/))

const pages = [
  '/',
  '/what-we-do',
  '/how-we-work',
  '/case-studies',
  '/partners',
  '/about',
  '/contact',
  '/legal/privacy',
  '/legal/terms',
  '/kubernetes',
  '/services/bare-metal-platforms',
  '/services/kubernetes-platforms',
  '/services/cloud-platforms',
  '/data-ai',
  '/products',
  '/products/sheriff',
  '/blog',
  '/blog/author/fraser',
  ...blogPosts,
]

test.describe('site smoke tests', () => {
  for (const path of pages) {
    test(`${path} loads`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.ok(), `${path} returns a successful response`).toBe(true)
      await expect(page.locator('body')).toBeVisible()
      await expect(page).toHaveTitle(/Frontier/)
      await expect(page.locator('main h1')).toContainText(/\S/)
    })
  }

  for (const [legacyPath, currentPath] of legacyRoutes) {
    test(`${legacyPath} redirects to ${currentPath}`, async ({ page }) => {
      const response = await page.goto(legacyPath)
      expect(response?.ok()).toBe(true)
      const target = new URL(currentPath, 'https://frontierhq.com')
      await expect(page).toHaveURL(
        (url) => url.pathname === target.pathname && url.hash === target.hash
      )
      if (target.hash) await expect(page.locator(target.hash)).toBeVisible()
    })
  }
})
