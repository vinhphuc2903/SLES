import { expect, type Page } from '@playwright/test'
import { login, password } from './helpers'

export async function forcedChange(page: Page, username: string, temporary: string) {
  await login(page, username, temporary)
  await expect(page).toHaveURL(/change-password$/)
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill(temporary)
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(password)
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Cập nhật mật khẩu' }).click()
  await expect(page).toHaveURL(/login$/)
  await login(page, username)
}

export async function mutation(page: Page, path: string, action: () => Promise<unknown>, method = 'POST') {
  const response = page.waitForResponse(r => r.url().endsWith('/api' + path) && r.request().method() === method)
  await action()
  const result = await response
  expect(result.ok(), `${method} ${path}: HTTP ${result.status()}`).toBe(true)
  return result.status() === 204 ? null : result.json()
}

export async function confirm(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

export function timestamp(value: string) {
  const result = Date.parse(value)
  expect(Number.isFinite(result), 'Timestamp must be valid').toBe(true)
  return result
}
