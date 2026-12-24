import { test, expect, type Page } from '@playwright/test'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const contentSlugs = (folder: string) =>
  readdirSync(resolve(__dirname, `../apps/web/src/content/${folder}`))
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -5))
const partnerSlugs = contentSlugs('partners')
const caseStudySlugs = contentSlugs('case-studies')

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

test('homepage shows customers, three platform services and resources', async ({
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
  ])
  await expect(
    capabilities.getByRole('link', {
      name: 'Learn more: Data centre and AI infrastructure',
    })
  ).toHaveAttribute('href', '/#data-centre-ai')
  await expect(
    capabilities.getByRole('link', {
      name: 'Learn more: Cloud and hybrid environments',
    })
  ).toHaveAttribute('href', '/#cloud-hybrid')
  await expect(
    capabilities.getByRole('link', {
      name: 'Learn more: Kubernetes engineering',
    })
  ).toHaveAttribute('href', '/#kubernetes')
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
  ).toHaveAttribute('href', '/partner')
  await expect(
    page.locator('#partners a[href^="/partner/#partner-"]')
  ).toHaveCount(6)
  expect(
    await page
      .locator('[data-case-study]')
      .evaluateAll((nodes) => nodes.map((node) => node.id).sort())
  ).toEqual(caseStudySlugs.map((slug) => `case-study-${slug}`).sort())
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

test('three service cards form one row on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const cards = page.locator('#what-we-do .platform-list > article')
  await expect(cards).toHaveCount(3)
  const bounds = await cards.evaluateAll((nodes) =>
    nodes.map((node) => {
      const { top, left, right } = node.getBoundingClientRect()
      return { top, left, right }
    })
  )
  expect(bounds[0].top).toBe(bounds[1].top)
  expect(bounds[0].top).toBe(bounds[2].top)
  expect(bounds[0].right).toBeLessThan(bounds[1].left)
  expect(bounds[1].right).toBeLessThan(bounds[2].left)
})

test('bare metal engineering opens inline and can be reopened at the same anchor', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const panel = page.locator('#data-centre-ai')
  const link = page.locator('#what-we-do').getByRole('link', {
    name: 'Learn more: Data centre and AI infrastructure',
    exact: true,
  })
  await expect(panel).not.toHaveAttribute('open', '')
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/#data-centre-ai$/)
  await expect(panel).toHaveAttribute('open', '')
  await expect(
    panel.getByRole('heading', {
      name: 'Infrastructure control planes for the platforms you own.',
    })
  ).toBeVisible()
  await expect(
    panel.getByText('Secure Linux configuration and baselines', { exact: true })
  ).toBeVisible()
  await expectAnchorBelowHeader(page, 'data-centre-ai')

  await panel.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(panel).not.toHaveAttribute('open', '')
  await link.click()
  await expect(panel).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'data-centre-ai')
})

test('cloud details expand independently and link to the inline case study', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#data-centre-ai')
  const bareMetal = page.locator('#data-centre-ai')
  const cloud = page.locator('#cloud-hybrid')
  const link = page.locator('#what-we-do').getByRole('link', {
    name: 'Learn more: Cloud and hybrid environments',
    exact: true,
  })
  await expect(cloud).not.toHaveAttribute('open', '')
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/#cloud-hybrid$/)
  await expect(cloud).toHaveAttribute('open', '')
  await expect(bareMetal).toHaveAttribute('open', '')
  await expect(
    cloud.getByText('Data centre exit planning and delivery', { exact: true })
  ).toBeVisible()
  await expectAnchorBelowHeader(page, 'cloud-hybrid')

  await cloud.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(cloud).not.toHaveAttribute('open', '')
  await expect(bareMetal).toHaveAttribute('open', '')
  await link.click()
  await expect(cloud).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'cloud-hybrid')

  await cloud
    .getByRole('link', {
      name: 'Helping an AI SaaS team move from virtual machines to Kubernetes',
      exact: true,
    })
    .click()
  const studyId = 'case-study-ai-saas-kubernetes-modernisation'
  await expect(page).toHaveURL(new RegExp(`/#${studyId}$`))
  await expect(page.locator(`#${studyId} details`)).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, studyId)
})

for (const id of ['data-centre-ai', 'cloud-hybrid', 'kubernetes']) {
  test(`${id} opens directly and from the partner directory`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/#${id}`)
    await expect(page.locator(`#${id}`)).toHaveAttribute('open', '')
    await expectAnchorBelowHeader(page, id)

    await page.goto('/partner/#partner-nutanix')
    const partner = page.locator('#partner-nutanix')
    await expect(partner).toHaveAttribute('open', '')
    const link = partner.locator(`a[href="/#${id}"]`)
    await expect(link).toHaveCount(1)
    await link.click()
    await expect(page).toHaveURL(new RegExp(`/#${id}$`))
    await expect(page.locator(`#${id}`)).toHaveAttribute('open', '')
    await expectAnchorBelowHeader(page, id)
  })
}

test('the partner directory contains every profile and expands independently', async ({
  page,
}) => {
  await page.goto('/partner')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /^https:\/\/frontierhq\.com\/partner\/?$/
  )
  const entries = page.locator('[data-partner-entry]')
  await expect(entries).toHaveCount(partnerSlugs.length)
  expect(
    await entries.evaluateAll((nodes) => nodes.map((node) => node.id).sort())
  ).toEqual(partnerSlugs.map((slug) => `partner-${slug}`).sort())
  await expect(page.locator('[data-partner-entry][open]')).toHaveCount(0)
  const redHat = page.locator('#partner-red-hat')
  const nutanix = page.locator('#partner-nutanix')
  await redHat.locator('summary').press('Enter')
  await expect(redHat).toHaveAttribute('open', '')
  await expect(
    redHat.getByRole('heading', { name: 'Technology in scope' })
  ).toBeVisible()
  await expect(
    redHat.getByRole('heading', { name: 'Where we help' })
  ).toBeVisible()
  const website = redHat.getByRole('link', {
    name: 'Visit Red Hat',
    exact: true,
  })
  await expect(website).toHaveAttribute('target', '_blank')
  await expect(website).toHaveAttribute('rel', 'noopener noreferrer')
  await nutanix.locator('summary').press('Enter')
  await expect(nutanix).toHaveAttribute('open', '')
  await expect(redHat).toHaveAttribute('open', '')
  await redHat.locator('summary').press('Space')
  await expect(redHat).not.toHaveAttribute('open', '')
  await expect(nutanix).toHaveAttribute('open', '')
})

test('homepage partner logos lead to the matching expanded profile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#partners')
  const link = page
    .locator('#partners')
    .getByRole('link', { name: 'Learn more about Red Hat', exact: true })
  await expect(link).toHaveAttribute('href', '/partner/#partner-red-hat')
  await link.click()
  await expect(page).toHaveURL(/\/partner\/#partner-red-hat$/)
  await expect(page.locator('#partner-red-hat')).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'partner-red-hat')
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

  await page.goto('/contact')
  await page
    .getByRole('navigation', { name: 'Footer navigation' })
    .getByRole('link', { name: 'How we work', exact: true })
    .click()
  await expect(page).toHaveURL(/\/#how-we-work$/)
  await expectAnchorBelowHeader(page, 'how-we-work')
})

test('the standalone Kubernetes page remains available for the CNCF directory', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/kubernetes')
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

test('Kubernetes details expand inline and the footer leads to them', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#cloud-hybrid')
  const panel = page.locator('#kubernetes')
  const cloud = page.locator('#cloud-hybrid')
  const link = page.locator('#what-we-do').getByRole('link', {
    name: 'Learn more: Kubernetes engineering',
    exact: true,
  })
  await expect(panel).not.toHaveAttribute('open', '')
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/#kubernetes$/)
  await expect(panel).toHaveAttribute('open', '')
  await expect(cloud).toHaveAttribute('open', '')
  await expect(
    panel.getByRole('heading', {
      name: 'Build a Kubernetes platform your teams can depend on.',
    })
  ).toBeVisible()
  await expectAnchorBelowHeader(page, 'kubernetes')

  await panel.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(panel).not.toHaveAttribute('open', '')
  await link.click()
  await expect(panel).toHaveAttribute('open', '')
  await expect(cloud).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'kubernetes')

  await panel.locator('summary').press('Enter')
  await expect(panel).not.toHaveAttribute('open', '')
  await page.goBack()
  await expect(page).toHaveURL(/\/#cloud-hybrid$/)
  await expectAnchorBelowHeader(page, 'cloud-hybrid')
  await page.goForward()
  await expect(page).toHaveURL(/\/#kubernetes$/)
  await expect(panel).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'kubernetes')

  await page.goto('/contact')
  const footerLink = page
    .getByRole('navigation', { name: 'Footer navigation' })
    .getByRole('link', { name: 'Kubernetes', exact: true })
  await expect(footerLink).toHaveAttribute('href', '/#kubernetes')
  await footerLink.click()
  await expect(page).toHaveURL(/\/#kubernetes$/)
  await expect(page.locator('#kubernetes')).toHaveAttribute('open', '')
  await expectAnchorBelowHeader(page, 'kubernetes')
})

test('case studies expand independently from the keyboard', async ({
  page,
}) => {
  await page.goto('/#case-studies')
  const studies = page.locator('[data-case-study]')
  await expect(studies).toHaveCount(caseStudySlugs.length)
  await expect(studies.locator('details[open]')).toHaveCount(0)
  await expect(
    page.locator('#case-study-modernising-critical-hybrid-platform-estate dd')
  ).toHaveText('40%')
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
  await expect(studies.locator('details[open]')).toHaveCount(
    caseStudySlugs.length
  )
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
      '/partner',
      '/legal/privacy',
      '/#cloud-hybrid',
      '/events',
      '/events/beyond-observability-2026',
    ]) {
      const response = await page.goto(path)
      expect(response?.ok(), path).toBe(true)
      if (path === '/') {
        await page
          .getByRole('link', {
            name: 'Learn more: Data centre and AI infrastructure',
            exact: true,
          })
          .click()
        await expect(page.locator('#data-centre-ai')).toHaveAttribute(
          'open',
          ''
        )
        await page
          .getByRole('link', {
            name: 'Learn more: Cloud and hybrid environments',
            exact: true,
          })
          .click()
        await expect(page.locator('#cloud-hybrid')).toHaveAttribute('open', '')
        await page
          .getByRole('link', {
            name: 'Learn more: Kubernetes engineering',
            exact: true,
          })
          .click()
        await expect(page.locator('#kubernetes')).toHaveAttribute('open', '')
      }
      if (path === '/partner') {
        for (const slug of ['nutanix', 'sonatype']) {
          const entry = page.locator(`#partner-${slug}`)
          await entry.locator('summary').press('Enter')
          await expect(entry).toHaveAttribute('open', '')
        }
      }
      const documentWidth = await page.evaluate(
        () => document.documentElement.scrollWidth
      )
      expect(documentWidth, path).toBeLessThanOrEqual(width)
    }
  })
}

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false })

  test('inline engineering details work without JavaScript', async ({
    page,
  }) => {
    await page.goto('/')
    const panel = page.locator('#data-centre-ai')
    await expect(panel).not.toHaveAttribute('open', '')
    await panel.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(panel).toHaveAttribute('open', '')
    await expect(
      panel.getByText('Secure Linux configuration and baselines', {
        exact: true,
      })
    ).toBeVisible()

    const cloud = page.locator('#cloud-hybrid')
    await cloud.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(cloud).toHaveAttribute('open', '')
    await expect(panel).toHaveAttribute('open', '')
    await expect(
      cloud.getByText('Data centre exit planning and delivery', { exact: true })
    ).toBeVisible()

    const kubernetes = page.locator('#kubernetes')
    await kubernetes.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(kubernetes).toHaveAttribute('open', '')
    await expect(cloud).toHaveAttribute('open', '')
    await expect(panel).toHaveAttribute('open', '')
    await expect(
      kubernetes.getByText('Application containerisation and migration', {
        exact: true,
      })
    ).toBeVisible()
  })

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

  test('partner profiles expand without JavaScript', async ({ page }) => {
    await page.goto('/partner')
    const entry = page.locator('#partner-sonatype')
    await entry.locator('summary').press('Enter')
    await expect(entry).toHaveAttribute('open', '')
    await expect(entry.getByRole('heading', { level: 3 })).toBeVisible()
    await expect(
      entry.getByRole('link', { name: 'Visit Sonatype', exact: true })
    ).toBeVisible()
  })
})
