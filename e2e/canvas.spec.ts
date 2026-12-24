import { expect, test } from '@playwright/test'

test.describe('TuvalAI E2E ve Görsel Snapshot Testleri', () => {
  test('Z1-Z7: Giriş, boş tuval, niyetten kutu, onay/red, iyileştirme, silme, kalıcılık ve kullanıcı izolasyonu', async ({
    page,
  }) => {
    await page.goto('/')

    // Z1: Login
    await page.fill('#username-input', 'demo_ogrenci')
    await page.click('button[type="submit"]')
    await expect(page.getByTestId('user-badge')).toContainText('@demo_ogrenci')

    // Z2: Empty canvas on first login
    await expect(page.getByTestId('empty-canvas')).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/empty-canvas.png' })

    // Z3 + Z4: Create first widget (Countdown) & Accept
    await page.getByTestId('intent-input').fill('Final sınavıma geri sayım koy 2027-01-15')
    await page.getByTestId('intent-submit').click()
    await expect(page.getByTestId('preview-modal')).toBeVisible()
    await expect(page.getByTestId('preview-modal')).toContainText('Saklayayım mı?')
    await page.getByTestId('preview-accept').click()
    await expect(page.getByTestId('widget-card-countdown')).toBeVisible()

    // Z4: Reject a widget ("Hayır")
    await page.getByTestId('intent-input').fill('Toplantı notu: bunu reddedeceğim')
    await page.getByTestId('intent-submit').click()
    await expect(page.getByTestId('preview-modal')).toBeVisible()
    await page.getByTestId('preview-reject').click()
    await expect(page.getByTestId('preview-modal')).toBeHidden()
    await expect(page.getByTestId('widget-card-note')).toHaveCount(0)

    // Add 3 more widgets (total 4 widgets for README screenshot)
    const intents = [
      'Bugünkü yapılacaklarım',
      'İstanbul hava durumu',
      'Haftalık çalışma grafiği',
    ]
    for (const intent of intents) {
      await page.getByTestId('intent-input').fill(intent)
      await page.getByTestId('intent-submit').click()
      await expect(page.getByTestId('preview-modal')).toBeVisible()
      await page.getByTestId('preview-accept').click()
    }

    await expect(page.getByTestId('widget-card-todo')).toBeVisible()
    await expect(page.getByTestId('widget-card-weather')).toBeVisible()
    await expect(page.getByTestId('widget-card-chart')).toBeVisible()

    // Z6: Refine countdown widget (add progress bar + purple color)
    const countdownCard = page.getByTestId('widget-card-countdown')
    await countdownCard.getByLabel('Kutuyu iyileştir').click()
    await expect(page.getByTestId('refine-dialog')).toBeVisible()
    await page
      .getByTestId('refine-dialog')
      .locator('input')
      .fill('ilerleme çubuğu ekle ve rengini mor yap')
    await page.getByTestId('refine-dialog').locator('button[type="submit"]').click()
    await expect(page.getByTestId('preview-modal')).toBeVisible()
    await page.getByTestId('preview-accept').click()
    await expect(countdownCard.getByTestId('countdown-progress')).toBeVisible()

    // Capture filled canvas screenshot (4 widgets) for README
    await page.waitForTimeout(400)
    await page.screenshot({ path: 'docs/screenshots/filled-canvas.png' })

    // Z7: Reload page and verify persistence
    await page.reload()
    await expect(page.getByTestId('widget-card-countdown')).toBeVisible()
    await expect(page.getByTestId('widget-card-todo')).toBeVisible()
    await expect(page.getByTestId('widget-card-weather')).toBeVisible()
    await expect(page.getByTestId('widget-card-chart')).toBeVisible()

    // Z6: Delete one widget
    await page.getByTestId('widget-card-chart').getByLabel('Kutuyu sil').click()
    await expect(page.getByTestId('widget-card-chart')).toHaveCount(0)

    // Z1: Logout and verify another user sees an empty canvas
    await page.getByTestId('logout-btn').click()
    await page.fill('#username-input', 'baska_kullanici')
    await page.click('button[type="submit"]')
    await expect(page.getByTestId('empty-canvas')).toBeVisible()
  })

  test('Z9: API anahtarı eksik/hatalı olduğunda sayfa çökmeden kullanıcıya anlaşılır mesaj gösterir', async ({
    page,
  }) => {
    await page.goto('/')
    await page.fill('#username-input', 'hata_testi')
    await page.click('button[type="submit"]')

    await page.getByTestId('open-settings').click()
    await page.getByText('Google Gemini Flash (Kendi Anahtarın)').click()
    await page.getByRole('button', { name: 'Kaydet' }).click()

    await page.getByTestId('intent-input').fill('İstanbul hava durumu')
    await page.getByTestId('intent-submit').click()

    await expect(page.getByTestId('error-banner')).toBeVisible()
    await expect(page.getByTestId('error-banner')).toContainText('Gemini API anahtarı')
  })

  test('Görsel Snapshot Testi: Sabit tuval durumu piksel karşılaştırması', async ({
    page,
  }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const user = {
        username: 'snapshot_user',
        displayName: 'SnapshotUser',
        createdAt: '2026-12-24T00:00:00.000Z',
      }
      localStorage.setItem('tuvalai_session_v1', JSON.stringify(user))
      localStorage.setItem('tuvalai_theme_v1', 'dark')
      localStorage.setItem(
        'tuvalai_widgets_v1_snapshot_user',
        JSON.stringify([
          {
            id: 'snap-1',
            x: 0,
            y: 0,
            w: 4,
            h: 3,
            pinned: false,
            createdAt: '2026-12-24T00:00:00.000Z',
            updatedAt: '2026-12-24T00:00:00.000Z',
            spec: {
              type: 'note',
              title: 'Ders Notu',
              content: 'AI çıktısı kodsa test edilir. Determinizm için temperature: 0.',
              accent: 'amber',
              w: 4,
              h: 3,
            },
          },
          {
            id: 'snap-2',
            x: 4,
            y: 0,
            w: 4,
            h: 3,
            pinned: false,
            createdAt: '2026-12-24T00:00:00.000Z',
            updatedAt: '2026-12-24T00:00:00.000Z',
            spec: {
              type: 'todo',
              title: 'Bugünkü Yapılacaklarım',
              accent: 'emerald',
              w: 4,
              h: 3,
              items: [
                { id: '1', text: 'Golden set testlerini çalıştır', done: true },
                { id: '2', text: 'Playwright snapshot al', done: true },
                { id: '3', text: 'Canlı yayına al', done: false },
              ],
            },
          },
          {
            id: 'snap-3',
            x: 8,
            y: 0,
            w: 4,
            h: 3,
            pinned: false,
            createdAt: '2026-12-24T00:00:00.000Z',
            updatedAt: '2026-12-24T00:00:00.000Z',
            spec: {
              type: 'chart',
              title: 'Haftalık Çalışma Saatleri',
              chartType: 'bar',
              unit: 'sa',
              accent: 'violet',
              w: 4,
              h: 3,
              data: [
                { label: 'Pzt', value: 4 },
                { label: 'Sal', value: 5 },
                { label: 'Çar', value: 3 },
                { label: 'Per', value: 6 },
                { label: 'Cum', value: 5 },
              ],
            },
          },
        ])
      )
    })

    await page.reload()
    await expect(page.getByTestId('widget-card-note')).toBeVisible()
    await expect(page.getByTestId('widget-card-todo')).toBeVisible()
    await expect(page.getByTestId('widget-card-chart')).toBeVisible()
    await expect(page).toHaveScreenshot('fixed-canvas.png', {
      maxDiffPixelRatio: 0.02,
    })
  })
})
