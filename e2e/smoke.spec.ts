import { expect, test } from '@playwright/test'
import {
  bookAttraction,
  expandPass,
  expectActivePasses,
  expectToast,
  goTo,
  openApp,
  passCard,
  passCardsFor,
} from './support/app.ts'

test.describe('FastPass VIP smoke', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page)
  })

  test('loads seeded demo state @smoke', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Disney FastPass VIP' })).toBeVisible()
    await expectActivePasses(page, 2)
    await expect(page.getByTestId('reride-tokens')).toHaveAttribute('data-count', '3')
    await expect(page.getByTestId('attraction-card-mk-space')).toBeVisible()
  })

  test('book a VIP pass @smoke', async ({ page }) => {
    await bookAttraction(page, 'mk-thunder')

    await expectToast(page, 'VIP pass reserved')
    await expect(page.getByTestId('tab-passes')).toHaveAttribute('aria-pressed', 'true')
    const upcoming = page.getByTestId('upcoming-passes')
    await expect(upcoming).toHaveAttribute('data-count', '3')
    await expect(passCardsFor(page, 'mk-thunder')).toHaveAttribute('data-status', 'upcoming')
    await expectActivePasses(page, 3)
  })

  test('cancel a VIP pass @smoke', async ({ page }) => {
    await goTo(page, 'passes')
    const card = passCard(page, 'seed-haunted')
    await expandPass(card)

    await card.getByTestId('pass-cancel').click()
    await card.getByTestId('pass-cancel-confirm').click()

    await expectToast(page, 'Pass cancelled')
    await expect(card).toHaveCount(0)
    await expect(page.getByTestId('upcoming-passes')).toHaveAttribute('data-count', '1')
    await expectActivePasses(page, 1)
  })

  test('reschedule a VIP pass @smoke', async ({ page }) => {
    await goTo(page, 'passes')
    const card = passCard(page, 'seed-haunted')
    const originalStart = await card.getByTestId('pass-window').getAttribute('data-window-start')
    await expandPass(card)
    await card.getByTestId('pass-reschedule').click()

    const modal = page.getByTestId('reservation-modal')
    await expect(modal).toHaveAttribute('data-mode', 'reschedule')
    const openOption = modal.locator('[data-testid="window-option"][data-warn="false"][aria-pressed="false"]').first()
    const newStart = await openOption.getAttribute('data-window-start')
    expect(newStart).toBeTruthy()
    expect(newStart).not.toBe(originalStart)
    const option = modal.locator(`[data-testid="window-option"][data-window-start="${newStart}"]`)
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
    await modal.getByTestId('reservation-confirm').click()
    await expect(modal).toBeHidden()

    await expectToast(page, 'Pass rescheduled')
    await expect(card.getByTestId('pass-window')).toHaveAttribute('data-window-start', newStart!)
    await expect(card).toHaveAttribute('data-status', 'upcoming')
    await expectActivePasses(page, 2)
  })

  test('redeem a VIP pass @smoke', async ({ page }) => {
    await goTo(page, 'passes')
    const card = passCard(page, 'seed-space')
    await expandPass(card)

    await card.getByTestId('pass-redeem').click()

    await expectToast(page, 'Scan accepted')
    await expect(card).toHaveAttribute('data-status', 'redeemed')
    await expect(page.getByTestId('redeemed-passes').getByTestId('pass-card-seed-space')).toBeVisible()
    await expect(page.getByTestId('redeemed-passes')).toHaveAttribute('data-count', '2')
    await expectActivePasses(page, 1)
  })

  test('itinerary shows seeded and newly booked passes @smoke', async ({ page }) => {
    await goTo(page, 'itinerary')
    const list = page.getByTestId('itinerary-list')
    await expect(list.getByTestId('itinerary-item-seed-jungle')).toBeVisible()
    await expect(list.getByTestId('itinerary-item-seed-space')).toContainText('Space Mountain')
    await expect(list.getByTestId('itinerary-item-seed-haunted')).toContainText('Haunted Mansion')
    await expect(list.getByTestId('itinerary-item-lounge')).toBeVisible()

    await goTo(page, 'attractions')
    await bookAttraction(page, 'mk-thunder')
    const reservationId = (await passCardsFor(page, 'mk-thunder').getAttribute('data-testid'))!.replace('pass-card-', '')

    await goTo(page, 'itinerary')
    await expect(list.getByTestId(`itinerary-item-${reservationId}`)).toContainText('Big Thunder Mountain Railroad')
    await expect(list.locator('[data-kind="pass"]')).toHaveCount(4)
  })

  test('reset demo restores seeded state @smoke', async ({ page }) => {
    await goTo(page, 'passes')
    const card = passCard(page, 'seed-haunted')
    await expandPass(card)
    await card.getByTestId('pass-cancel').click()
    await card.getByTestId('pass-cancel-confirm').click()
    await expectActivePasses(page, 1)

    await page.getByTestId('reset-demo').click()
    await page.getByTestId('reset-dialog').getByTestId('reset-confirm').click()

    await expectToast(page, 'Demo reset')
    await expectActivePasses(page, 2)
    await goTo(page, 'passes')
    await expect(passCard(page, 'seed-haunted')).toBeVisible()
  })
})
