import { expect, test, type Page } from '@playwright/test'
import { expectToast, openApp } from './support/app.ts'

async function openNotes(page: Page, memberId: string) {
  await page.getByTestId(`member-notes-open-${memberId}`).click()
  const dialog = page.getByTestId('guest-notes-dialog')
  await expect(dialog).toHaveAttribute('data-member-id', memberId)
  return dialog
}

function indicator(page: Page, memberId: string) {
  return page.getByTestId(`member-notes-indicator-${memberId}`)
}

test.describe('Guest notes and accessibility needs (AB#117)', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page)
  })

  test('host adds notes and needs to a party member and they persist after reload [TC-19] @guest-notes', async ({ page }) => {
    const notes = 'Confirm 44 in height before thrill rides'
    await expect(indicator(page, 'leo')).toHaveCount(0)

    const dialog = await openNotes(page, 'leo')
    await expect(dialog).toContainText('Leo Rivera')
    await expect(dialog.getByTestId('guest-notes-counter')).toHaveText('0/200')
    await dialog.getByTestId('guest-notes-input').fill(notes)
    await expect(dialog.getByTestId('guest-notes-counter')).toHaveText(`${notes.length}/200`)
    await dialog.getByTestId('guest-need-height').check()
    await dialog.getByTestId('guest-need-sensory').check()
    await dialog.getByTestId('guest-notes-save').click()

    await expect(dialog).toBeHidden()
    await expectToast(page, 'Guest notes saved')
    await expect(indicator(page, 'leo')).toBeVisible()
    await expect(page.getByTestId('party-member-leo')).toHaveAttribute('data-has-notes', 'true')

    await page.reload()
    await expect(indicator(page, 'leo')).toBeVisible()
    const reopened = await openNotes(page, 'leo')
    await expect(reopened.getByTestId('guest-notes-input')).toHaveValue(notes)
    await expect(reopened.getByTestId('guest-need-height')).toBeChecked()
    await expect(reopened.getByTestId('guest-need-sensory')).toBeChecked()
    await expect(reopened.getByTestId('guest-need-mobility')).not.toBeChecked()
  })

  test('notes and needs show in the reservation panel and Reset Demo clears them [TC-20] @guest-notes', async ({ page }) => {
    const dialog = await openNotes(page, 'maya')
    await dialog.getByTestId('guest-notes-input').fill('Uses ECV; needs ramp access')
    await dialog.getByTestId('guest-need-mobility').check()
    await dialog.getByTestId('guest-notes-save').click()
    await expect(indicator(page, 'maya')).toBeVisible()

    await page.getByTestId('attraction-card-mk-thunder').getByTestId('attraction-reserve').click()
    const modal = page.getByTestId('reservation-modal')
    const mayaNotes = modal.getByTestId('modal-member-notes-maya')
    await expect(mayaNotes).toContainText('Uses ECV; needs ramp access')
    await expect(modal.getByTestId('modal-member-need-maya-mobility')).toHaveText('Wheelchair / ECV')
    await expect(modal.getByTestId('modal-member-notes-sam')).toHaveCount(0)

    await modal.getByTestId('modal-member-maya').click()
    await expect(mayaNotes).toHaveCount(0)
    await modal.getByTestId('reservation-cancel').click()

    await page.getByTestId('reset-demo').click()
    await page.getByTestId('reset-dialog').getByTestId('reset-confirm').click()
    await expectToast(page, 'Demo reset')
    await expect(indicator(page, 'maya')).toHaveCount(0)
    await page.getByTestId('attraction-card-mk-thunder').getByTestId('attraction-reserve').click()
    await expect(page.getByTestId('modal-member-notes-maya')).toHaveCount(0)
  })

  test('notes over 200 characters cannot be saved [TC-21] @guest-notes @negative', async ({ page }) => {
    const dialog = await openNotes(page, 'sam')
    const input = dialog.getByTestId('guest-notes-input')
    const save = dialog.getByTestId('guest-notes-save')
    const counter = dialog.getByTestId('guest-notes-counter')

    await input.fill('x'.repeat(201))
    await expect(counter).toHaveText('201/200')
    await expect(counter).toHaveAttribute('data-over', 'true')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog.getByTestId('guest-notes-error')).toHaveText('Notes must be 200 characters or fewer.')
    await expect(save).toBeDisabled()

    await input.press('Backspace')
    await expect(counter).toHaveText('200/200')
    await expect(dialog.getByTestId('guest-notes-error')).toHaveCount(0)
    await expect(save).toBeEnabled()
    await save.click()
    await expect(indicator(page, 'sam')).toBeVisible()
  })

  test('whitespace-only notes with no needs clear existing notes [TC-21] @guest-notes @negative', async ({ page }) => {
    const dialog = await openNotes(page, 'sam')
    await dialog.getByTestId('guest-notes-input').fill('Prefers front row')
    await dialog.getByTestId('guest-need-dietary').check()
    await dialog.getByTestId('guest-notes-save').click()
    await expect(indicator(page, 'sam')).toBeVisible()

    const reopened = await openNotes(page, 'sam')
    await reopened.getByTestId('guest-notes-input').fill('     ')
    await reopened.getByTestId('guest-need-dietary').uncheck()
    await reopened.getByTestId('guest-notes-save').click()

    await expectToast(page, 'Guest notes cleared')
    await expect(indicator(page, 'sam')).toHaveCount(0)
    await expect(page.getByTestId('party-member-sam')).toHaveAttribute('data-has-notes', 'false')
    await page.reload()
    await expect(indicator(page, 'sam')).toHaveCount(0)
  })
})
