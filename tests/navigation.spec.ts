import { test, expect, type Page } from '@playwright/test'

const sections = [
  { label: 'What we do', id: 'what-we-do' },
  { label: 'How we work', id: 'how-we-work' },
  { label: 'Case studies', id: 'case-studies' },
  { label: 'Our partners', id: 'partners' },
]

async function expectAnchorBelowHeader(page: Page, id: string) {
  await expect
    .poll(async () =>
      page.evaluate((targetId) => {
        const header = document.querySelector('[data-site-header]')
        const target = document.getElementById(targetId)
        if (!header || !target) return -1
        return Math.round(
          target.getBoundingClientRect().top -
            header.getBoundingClientRect().bottom
        )
      }, id)
    )
    .toBe(24)
}

test.beforeEach(async ({ page }) => {
  await page.route('https://server.fillout.com/**', (route) => route.abort())
})

test('homepage shows customers, platform services, delivery work and resources', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('main > section').first()).toHaveAttribute(
    'id',
    'top'
  )
  expect(
    await page
      .locator('main section[id]')
      .evaluateAll((nodes) => nodes.map((node) => node.id))
  ).toEqual([
    'top',
    'what-we-do',
    'how-we-work',
    'case-studies',
    'partners',
    'articles-and-events',
    'cta',
  ])
  await expect(page.locator('#top li')).toHaveText([
    'Vitol',
    'HSBC',
    'Fidelity',
    'SIX Group',
    'SITA',
  ])
  const capabilities = page.locator('#what-we-do')
  await expect(capabilities.getByRole('heading', { level: 3 })).toHaveText([
    'Data centre and AI infrastructure',
    'Cloud and hybrid environments',
    'Kubernetes engineering',
    'What we deliver',
  ])
  await expect(capabilities.locator('dt')).toHaveText([
    'Architecture and integration',
    'Developer platforms and delivery',
    'Migration and modernisation',
    'Data platforms and analytics',
  ])
  await expect(
    capabilities.getByRole('link', {
      name: 'Explore bare metal engineering',
    })
  ).toHaveAttribute('href', '/services/bare-metal-platforms')
  await expect(
    capabilities.getByRole('link', {
      name: 'Explore cloud and hybrid engineering',
    })
  ).toHaveAttribute('href', '/services/cloud-platforms')
  await expect(
    capabilities.getByRole('link', {
      name: 'Explore platform engineering and CI/CD',
    })
  ).toHaveAttribute('href', '/services/platform-engineering-and-cicd')
  await expect(
    capabilities.getByRole('link', {
      name: 'Explore data and AI engineering',
    })
  ).toHaveAttribute('href', '/data-ai')
  await expect(capabilities.locator('a[href="/what-we-do"]')).toHaveCount(0)
  await expect(
    page
      .locator('#articles-and-events')
      .getByRole('link', { name: 'View all events' })
  ).toHaveAttribute('href', '/events')
  await expect(page.locator('#how-we-work ol > li')).toHaveCount(5)
  await expect(page.locator('#partners li')).toHaveCount(6)
  await expect(
    page.locator('#partners').getByRole('link', { name: 'View all partners' })
  ).toHaveAttribute('href', '/partners')
  await expect(
    page
      .locator('#case-studies')
      .getByRole('link', { name: 'View all case studies' })
  ).toHaveAttribute('href', '/case-studies')
  await expect(page.locator('footer')).toContainText(
    'Memberships & certifications'
  )
  await expect(
    page.locator('a[href^="/case-studies/"], a[href^="/partners/"]')
  ).toHaveCount(0)
  for (const link of await page
    .getByRole('link', { name: 'Let’s talk', exact: true })
    .all()) {
    await expect(link).toHaveAttribute('href', '/contact')
  }
})

test('desktop anchors track the section, focus, manual scrolling, and history', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  const navigation = page.locator('.desktop-links')
  await expect(navigation.locator('[aria-current]')).toHaveCount(0)

  for (const { label, id } of sections) {
    const link = navigation.getByRole('link', { name: label, exact: true })
    await expect(link).toHaveAttribute('href', `/#${id}`)
    await link.click()
    await expect(page).toHaveURL(new RegExp(`/#${id}$`))
    await expectAnchorBelowHeader(page, id)
    await expect(link).toHaveAttribute('aria-current', 'location')
    await page.mouse.move(0, 0)
    await expect(link).toHaveCSS('font-weight', '700')
    await expect(link).not.toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)')
    await expect(page.locator(`#${id}`)).toBeFocused()
  }

  await page.goBack()
  await expect(page).toHaveURL(/\/#case-studies$/)
  await expectAnchorBelowHeader(page, 'case-studies')
  await expect(
    navigation.getByRole('link', { name: 'Case studies', exact: true })
  ).toHaveAttribute('aria-current', 'location')

  await page
    .locator('#how-we-work')
    .evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await expect(
    navigation.getByRole('link', { name: 'How we work', exact: true })
  ).toHaveAttribute('aria-current', 'location')
  await page
    .locator('#cta')
    .evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await expect(navigation.locator('[aria-current]')).toHaveCount(0)
})

test('mobile navigation closes after a jump and supports Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const menu = page.locator('.mobile-navigation')
  const toggle = menu.locator('summary')
  await toggle.click()
  await expect(menu).toHaveAttribute('open', '')
  await page.keyboard.press('Escape')
  await expect(menu).not.toHaveAttribute('open', '')
  await expect(toggle).toBeFocused()

  await page.keyboard.press('Enter')
  await menu.getByRole('link', { name: 'Case studies', exact: true }).click()
  await expect(menu).not.toHaveAttribute('open', '')
  await expect(page).toHaveURL(/\/#case-studies$/)
  await expectAnchorBelowHeader(page, 'case-studies')
  await expect(page.locator('#case-studies')).toBeFocused()
  await toggle.click()
  await expect(
    menu.getByRole('link', { name: 'Case studies', exact: true })
  ).toHaveAttribute('aria-current', 'location')
})

test('supporting pages link back to the correct homepage section', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/contact', '/legal/privacy', '/kubernetes']) {
    const response = await page.goto(path)
    expect(response?.ok(), path).toBe(true)
    await page
      .locator('.desktop-links')
      .getByRole('link', { name: 'Our partners', exact: true })
      .click()
    await expect(page).toHaveURL(/\/#partners$/)
    await expectAnchorBelowHeader(page, 'partners')
    await expect(page.locator('.desktop-links [aria-current]')).toHaveText(
      'Our partners'
    )
  }
})

test('Kubernetes has a standalone professional services page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await expect(
    page
      .getByRole('navigation', { name: 'Footer navigation' })
      .getByRole('link', {
        name: 'Kubernetes',
      })
  ).toHaveAttribute('href', '/kubernetes')
  await page
    .locator('#what-we-do')
    .getByRole('link', { name: 'Explore Kubernetes services', exact: true })
    .click()
  await expect(page).toHaveURL(/\/kubernetes\/?$/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /^https:\/\/frontierhq\.com\/kubernetes\/?$/
  )
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
  await expect(page.locator('main h1')).toContainText('Kubernetes')
  const heroAction = page
    .locator('main > section')
    .first()
    .getByRole('link', { name: 'Talk to us about Kubernetes' })
  await expect(heroAction).toHaveAttribute('href', '/contact')
  await expect(heroAction).toBeInViewport({ ratio: 1 })
  for (const offering of [
    'consulting',
    'implementation',
    'training',
    'support',
  ]) {
    await expect(
      page.getByRole('heading', { name: `Kubernetes ${offering}`, exact: true })
    ).toBeVisible()
  }
  await expect(
    page.getByRole('link', { name: /Helping an AI SaaS team/ })
  ).toHaveAttribute('href', '/case-studies/ai-saas-kubernetes-modernisation')
  await expect(
    page.getByRole('heading', { name: 'Memberships & certifications' })
  ).toHaveCount(1)

  await page.setViewportSize({ width: 1024, height: 768 })
  await page.evaluate(() => document.fonts.ready)
  const overflowingHeadings = await page
    .locator('main h3')
    .evaluateAll((headings) =>
      headings
        .filter((heading) => heading.scrollWidth > heading.clientWidth + 1)
        .map((heading) => heading.textContent?.trim())
    )
  expect(overflowingHeadings).toEqual([])
})

test('case studies expand independently from the keyboard', async ({
  page,
}) => {
  await page.goto('/#case-studies')
  const studies = page.locator('[data-case-study]')
  await expect(studies).toHaveCount(3)
  await expect(studies.locator('details[open]')).toHaveCount(0)
  await expect(studies.locator('dl')).toHaveCount(2)
  await expect(studies.nth(1).locator('dd')).toHaveText('40%')
  for (const study of await studies.all()) {
    const toggle = study.locator('summary')
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(study.locator('details')).toHaveAttribute('open', '')
    for (const heading of ['Challenge', 'Approach', 'Outcome']) {
      await expect(
        study.getByRole('heading', { name: heading, exact: true })
      ).toBeVisible()
    }
  }
  await expect(studies.locator('details[open]')).toHaveCount(3)
  await expect(page).toHaveURL(/\/#case-studies$/)
  await studies.first().locator('summary').press('Space')
  await expect(studies.first().locator('details')).not.toHaveAttribute(
    'open',
    ''
  )
  await expect(studies.last().locator('details')).toHaveAttribute('open', '')
})

test('direct case-study anchors open the linked story', async ({ page }) => {
  const id = 'case-study-ai-saas-kubernetes-modernisation'
  await page.goto(`/#${id}`)
  await expect(page.locator(`#${id} details`)).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, id)
})

test('reduced motion makes section jumps immediate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  expect(
    await page
      .locator('html')
      .evaluate((node) => getComputedStyle(node).scrollBehavior)
  ).toBe('auto')
  await page
    .locator('.desktop-links')
    .getByRole('link', { name: 'How we work', exact: true })
    .click()
  await expectAnchorBelowHeader(page, 'how-we-work')
})

test('keyboard users can skip the repeated navigation', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'Skip to content' })
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
})

test('contact keeps the form, email fallback, and next steps inside the section', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/contact')
  await expect(page.locator('[data-fillout-id="9N3ay1kbTbus"]')).toHaveCount(1)
  await expect(page.locator('.contact-form-embed')).toHaveCSS('height', '0px')
  await expect(
    page.locator('main a[href="mailto:hello@frontierhq.com"]')
  ).toBeInViewport()
  await expect(
    page.locator('main a[href="tel:+441412047835"]')
  ).toBeInViewport()
  await expect(page.locator('main aside ol > li')).toHaveCount(3)
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const overflowingPanels = await page
      .locator('main .frontier-card')
      .evaluateAll((cards) =>
        cards
          .filter((card) => {
            const section = card.closest('section')
            return (
              section &&
              card.getBoundingClientRect().bottom >
                section.getBoundingClientRect().bottom + 1
            )
          })
          .map((card) => card.textContent?.trim().slice(0, 60))
      )
    expect(overflowingPanels).toEqual([])
  }
})

test('the primary contact action fits the first screen on a narrow phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'Talk to us about your platform' })
  ).toBeInViewport({ ratio: 1 })
})

for (const width of [320, 360, 390, 768, 900, 1440]) {
  test(`home and supporting pages fit a ${width}px viewport`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const path of [
      '/',
      '/contact',
      '/kubernetes',
      '/legal/privacy',
      '/services/cloud-platforms',
      '/events',
      '/events/beyond-observability-2026',
    ]) {
      const response = await page.goto(path)
      expect(response?.ok(), path).toBe(true)
      const documentWidth = await page.evaluate(
        () => document.documentElement.scrollWidth
      )
      expect(documentWidth, path).toBeLessThanOrEqual(width)
    }
  })
}

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false })

  test('anchors and native case-study disclosures work without JavaScript', async ({
    page,
  }) => {
    await page.goto('/')
    await page
      .locator('.desktop-links')
      .getByRole('link', { name: 'Case studies', exact: true })
      .click()
    await expect(page).toHaveURL(/\/#case-studies$/)
    await expectAnchorBelowHeader(page, 'case-studies')
    const study = page.locator('[data-case-study]').first()
    await study.locator('summary').click()
    await expect(study.locator('details')).toHaveAttribute('open', '')
    await expect(
      study.getByRole('heading', { name: 'Outcome', exact: true })
    ).toBeVisible()
  })
})
