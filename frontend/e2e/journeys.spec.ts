import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const air = {
  city: 'New Delhi',
  country: 'India',
  latitude: 28.61,
  longitude: 77.21,
  timezone: 'Asia/Kolkata',
  source: 'Open-Meteo Air Quality API · CAMS ENSEMBLE',
  source_url: 'https://open-meteo.com/en/docs/air-quality-api',
  status: 'model_estimate',
  updated_at: '2026-01-01T10:00:00Z',
  aqi: 168,
  category: 'Very Poor',
  pollutants: { pm2_5: 85.4, pm10: 120.2, no2: null, o3: 22.4, so2: null, co: 440.1 },
  hourly: [
    { time: '2026-01-01T08:00', aqi: 164, pm2_5: 83, pm10: 118 },
    { time: '2026-01-01T09:00', aqi: 168, pm2_5: 85, pm10: 120 },
    { time: '2026-01-01T10:00', aqi: 171, pm2_5: 87, pm10: 122 },
    { time: '2026-01-01T11:00', aqi: 169, pm2_5: 86, pm10: 121 },
  ],
}

const routine = {
  city: air.city,
  aqi_context: 'Very Poor',
  schedule_context: '9 AM – 5 PM',
  blocks: [
    {
      period: 'Morning',
      title: 'Plan a cleaner start',
      recommendation: 'Check conditions before leaving.',
      impact: 'Avoid a highly polluted period.',
    },
    {
      period: 'Afternoon',
      title: 'Match activity to the air',
      recommendation: 'Move exercise indoors.',
      impact: 'Reduce outdoor exertion.',
    },
    {
      period: 'Evening',
      title: 'Reset indoor air',
      recommendation: 'Avoid smoke indoors.',
      impact: 'Supports cleaner shared air.',
    },
  ],
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
})

async function mockAirApi(page: Page) {
  await page.route('**/api/air-quality**', async (route) => {
    if (route.request().url().includes('/coordinates')) {
      await route.fulfill({ json: { ...air, city: 'Current location', country: '' } })
    } else {
      await route.fulfill({ json: air })
    }
  })
}

async function waitForPageAnimations(page: Page) {
  await page.locator('.page-content').evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished))
  })
}

test('search, chart, routine, indoor, family, sustainable and assistant journeys', async ({
  page,
}) => {
  await mockAirApi(page)
  await page.route('**/api/routine', (route) => route.fulfill({ json: routine }))
  await page.route('**/api/assistant', async (route) => {
    const payload = route.request().postDataJSON()
    expect(payload.current_aqi).toBe(168)
    expect(payload.category).toBe('Very Poor')
    expect(payload.lifestyle).toBe('family')
    expect(payload.schedule).toContain('9:00')
    await route.fulfill({
      json: {
        reply:
          'Development mock: move vigorous outdoor exercise indoors and ventilate when outdoor air improves.',
        provider: 'development_mock',
        configured: true,
      },
    })
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: /where should we check the air/i })).toBeVisible()
  await page.getByRole('textbox', { name: /search city/i }).fill('New Delhi')
  await page.getByRole('button', { name: /search for city/i }).click()
  await expect(page.getByRole('heading', { name: /new delhi, india/i })).toBeVisible()
  await expect(page.getByText('168', { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: /AQI hourly model estimates/i })).toBeVisible()

  await waitForPageAnimations(page)
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const contrastDetails = audit.violations.flatMap(({ id, nodes }) =>
    nodes.map((node) => ({
      id,
      target: node.target.join(' '),
      ...node.any.find((check) => check.id === 'color-contrast')?.data,
    })),
  )
  expect(audit.violations, JSON.stringify(contrastDetails, null, 2)).toEqual([])

  await page
    .getByRole('navigation', { name: /primary/i })
    .getByRole('button', { name: /AI assistant/i })
    .click()
  await page
    .getByRole('textbox', { name: /ask an air quality question/i })
    .fill('How should I plan outdoor exercise?')
  await page.getByRole('button', { name: /send message/i }).click()
  await expect(page.getByText(/Development mock:/i)).toBeVisible()

  await page.getByRole('button', { name: /daily routine/i }).click()
  await page.getByRole('button', { name: /build my daily plan/i }).click()
  await expect(page.getByRole('heading', { name: /a thoughtful day in new delhi/i })).toBeVisible()
  await page.getByRole('button', { name: /ask ai to adapt this plan/i }).click()
  const assistantInput = page.getByRole('textbox', { name: /ask an air quality question/i })
  await expect(assistantInput).toHaveValue(/Adapt my rule-based plan/)
  await page.getByRole('button', { name: /send message/i }).click()
  await expect(page.getByText(/Development mock:/i)).toBeVisible()

  await page.getByRole('button', { name: /indoor air/i }).click()
  await expect(
    page.getByRole('heading', { name: /indoor air deserves a little care/i }),
  ).toBeVisible()
  await page.getByRole('button', { name: /family safety/i }).click()
  await expect(
    page.getByRole('heading', { name: /make space for the people who need it/i }),
  ).toBeVisible()
  await page.getByRole('button', { name: /sustainable living/i }).click()
  const action = page.getByRole('button', { name: /mark choose a shared ride as explored/i })
  await action.click()
  await expect(
    page.getByRole('button', { name: /unmark choose a shared ride as explored/i }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('all dashboard sections pass axe WCAG 2.2 AA checks', async ({ page }) => {
  await mockAirApi(page)
  await page.goto('/')
  await page.getByRole('textbox', { name: /search city/i }).fill('New Delhi')
  await page.getByRole('button', { name: /search for city/i }).click()
  await expect(page.getByText('168', { exact: true })).toBeVisible()

  const failures: Array<{ page: string; details: unknown[] }> = []
  for (const label of [
    'Overview',
    'AI assistant',
    'Daily routine',
    'Indoor air',
    'Sustainable living',
    'Family safety',
    'Pollution insights',
  ]) {
    if (label !== 'Overview') {
      await page
        .getByRole('navigation', { name: /primary/i })
        .getByRole('button', { name: new RegExp(label, 'i') })
        .click()
    }
    await waitForPageAnimations(page)
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const details = result.violations.flatMap(({ id, nodes }) =>
      nodes.map((node) => ({
        id,
        target: node.target.join(' '),
        ...node.any.find((check) => check.id === 'color-contrast')?.data,
      })),
    )
    if (details.length > 0) failures.push({ page: label, details })
  }
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([])
})

test('mobile navigation opens, closes with Escape, and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const toggle = page.locator('.mobile-menu')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('navigation', { name: /primary/i })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /open navigation/i })).toBeFocused()
})

test('keyboard users can skip navigation, search, and open the assistant', async ({ page }) => {
  await mockAirApi(page)
  await page.goto('/')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('textbox', { name: /search city/i })).toBeFocused()
  await page.keyboard.type('New Delhi')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /new delhi, india/i })).toBeVisible()

  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /open ai assistant/i })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: /ask an air quality question/i })).toBeVisible()
})

test('shows API failures and reports them accessibly', async ({ page }) => {
  await page.route('**/api/air-quality**', (route) =>
    route.fulfill({ status: 404, json: { detail: 'No matching city was found.' } }),
  )
  await page.goto('/')
  await page.getByRole('textbox', { name: /search city/i }).fill('Nowhereville')
  await page.getByRole('button', { name: /search for city/i }).click()
  await expect(page.getByRole('alert')).toContainText('No matching city was found.')
})

test('requests geolocation after the user action and loads the returned coordinates', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 28.61, longitude: 77.21 })
  await mockAirApi(page)
  await page.goto('/')

  const coordinateRequest = page.waitForRequest((request) =>
    request.url().includes('/air-quality/coordinates'),
  )
  await page.getByRole('button', { name: /use my current location/i }).click()
  const request = await coordinateRequest

  expect(request.url()).toContain('latitude=28.61')
  expect(request.url()).toContain('longitude=77.21')
  await expect(page.getByRole('heading', { name: 'Current location' })).toBeVisible()
})
