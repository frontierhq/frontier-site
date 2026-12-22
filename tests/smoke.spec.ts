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
  '/services/platform-engineering-and-cicd',
  '/data-ai',
  '/products',
  '/products/sheriff',
  '/blog',
  '/blog/author/fraser',
  '/events',
  '/events/beyond-observability-2026',
  '/events/openshift-virtualization-2026',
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

  test('events index leads to dated event pages and back', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.locator('[data-site-header] a[href="/events"]')
    ).toHaveCount(0)
    await expect(
      page
        .getByRole('navigation', { name: 'Footer navigation' })
        .getByRole('link', { name: 'Events', exact: true })
    ).toHaveAttribute('href', '/events')
    await page
      .getByRole('link', { name: 'View all events', exact: true })
      .click()
    await expect(page).toHaveURL(/\/events\/?$/)
    const past = page.locator('main section').filter({
      has: page.getByRole('heading', { name: 'Past events', exact: true }),
    })
    await past
      .getByRole('link', { name: 'Beyond observability with Komodor' })
      .click()
    await expect(page.locator('main h1')).toHaveText(
      'Beyond observability with Komodor'
    )
    await expect(page.locator('main time')).toHaveAttribute(
      'datetime',
      '2026-06-18'
    )
    await expect(page.getByText('This event has passed.')).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Register for this event' })
    ).toHaveCount(0)
    await page.getByRole('link', { name: 'All events', exact: true }).click()
    await expect(page).toHaveURL(/\/events\/?$/)
  })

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
