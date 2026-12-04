import { expect, test, type Page } from '@playwright/test'

/** Sayfa hatalarını ve konsol hatalarını toplar; test sonunda boş olmalıdır. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return errors
}

test('her modül hatasız açılır, canvas çizer ve metrik yayınlar', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')
  const nav = page.locator('nav ul button')
  const count = await nav.count()
  expect(count).toBeGreaterThanOrEqual(14)

  for (let i = 0; i < count; i++) {
    await nav.nth(i).click()
    await expect(nav.nth(i)).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('canvas').first()).toBeVisible()
    // Metrikler ~4 Hz yayınlanır: "bekleniyor" yazısı kaybolmalı.
    await page.waitForTimeout(800)
    await expect(page.getByText('Canlı Metrikler')).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('senaryo seçimi bağlantıya yazılır ve yeniden yüklemede korunur', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/#module=circuit-breaker')
  await page.getByRole('button', { name: 'Tam kesinti' }).click()
  await expect(page).toHaveURL(/module=circuit-breaker&scenario=outage/)

  await page.reload()
  await expect(page.locator('nav ul button[aria-current="page"]')).toHaveText('Circuit Breaker')
  await expect(page.getByRole('button', { name: 'Tam kesinti' })).toHaveClass(/ring-sky/)
  // Senaryo ayarları kaydırıcıya yansımalı (hata oranı %100).
  await expect(page.getByText('100%').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('adres çubuğundaki bağlantı elle değişince modül izlenir', async ({ page }) => {
  await page.goto('/#module=raft')
  await expect(page.locator('nav ul button[aria-current="page"]')).toHaveText('Raft Consensus')
  // Aynı sayfada yalnızca hash değişir: hashchange olayı tetiklenir (tam yükleme olmaz).
  await page.evaluate("location.hash = '#module=quorum&scenario=ap-split-brain'")
  await expect(page.locator('nav ul button[aria-current="page"]')).toHaveText('Quorum & CAP')
  await expect(page.getByRole('button', { name: 'AP: split-brain' })).toHaveClass(/ring-sky/)
})

test('geçersiz modül bağlantısı ilk modüle düşer', async ({ page }) => {
  await page.goto('/#module=yok&scenario=yok')
  await expect(page.locator('nav ul button[aria-current="page"]')).toHaveText('Load Balancer')
})

test('kurulum dosyası dışa aktarılır ve geri yüklenir; başka modülün dosyası reddedilir', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/#module=circuit-breaker')
  await page.getByRole('button', { name: 'Tam kesinti' }).click()

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Dışa aktar/ }).click()])
  expect(download.suggestedFilename()).toBe('circuit-breaker-setup.json')
  const content = await (await import('node:fs/promises')).readFile(await download.path(), 'utf-8')
  const file = JSON.parse(content)
  expect(file.module).toBe('circuit-breaker')
  expect(file.commands.length).toBeGreaterThan(0)

  // Yeni sayfada (varsayılan ayarlar) geri yükle: hata oranı kaydırıcısı %100 olmalı.
  await page.goto('/#module=circuit-breaker')
  await page.reload()
  await page.locator('input[type=file]').setInputFiles({ name: 'setup.json', mimeType: 'application/json', buffer: Buffer.from(content) })
  await expect(page.getByRole('status')).toContainText('komut uygulandı')
  await expect(page.getByText('100%').first()).toBeVisible()

  // Başka modülün dosyası reddedilir.
  const wrong = JSON.stringify({ ...file, module: 'raft' })
  await page.locator('input[type=file]').setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from(wrong) })
  await expect(page.getByRole('status')).toContainText('başka bir modüle')
  expect(errors).toEqual([])
})
