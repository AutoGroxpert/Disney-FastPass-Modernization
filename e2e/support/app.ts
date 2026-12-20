import { expect, type Locator, type Page } from '@playwright/test'

export type View = 'attractions' | 'passes' | 'itinerary'

// Each test gets a fresh browser context with empty localStorage, so the app boots
// into its seeded state: Magic Kingdom, full party of 5, three seeded passes
// (Space Mountain upcoming, Haunted Mansion upcoming, Jungle Cruise redeemed).
export async function openApp(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('tab-attractions')).toBeVisible()
}

export async function goTo(page: Page, view: View) {
  const tab = page.getByTestId(`tab-${view}`)
  await tab.click()
  await expect(tab).toHaveAttribute('aria-pressed', 'true')
}

export function passCard(page: Page, reservationId: string): Locator {
  return page.getByTestId(`pass-card-${reservationId}`)
}

export function passCardsFor(page: Page, attractionId: string): Locator {
  return page.locator(`[data-testid^="pass-card-"][data-attraction-id="${attractionId}"]`)
}

export async function expandPass(card: Locator) {
  const toggle = card.getByTestId('pass-toggle')
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  await expect(card.getByTestId('pass-details')).toBeVisible()
}

export async function expectActivePasses(page: Page, count: number) {
  await expect(page.getByTestId('active-passes')).toHaveAttribute('data-count', String(count))
}

export async function expectToast(page: Page, title: string) {
  await expect(page.getByTestId('toast').filter({ hasText: title })).toBeVisible()
}

export async function bookAttraction(page: Page, attractionId: string) {
  await page.getByTestId(`attraction-card-${attractionId}`).getByTestId('attraction-reserve').click()
  const modal = page.getByTestId('reservation-modal')
  await expect(modal).toHaveAttribute('data-mode', 'reserve')
  const confirm = modal.getByTestId('reservation-confirm')
  await expect(confirm).toBeEnabled()
  await confirm.click()
  await expect(modal).toBeHidden()
}
