import { test, expect } from '@playwright/test'

const pages = [
  '/',
  '/what-we-do',
  '/how-we-work',
  '/case-studies',
  '/partners',
  '/about',
  '/contact',
  '/kubernetes',
  '/services/bare-metal-platforms',
  '/services/kubernetes-platforms',
  '/services/cloud-platforms',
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
})
