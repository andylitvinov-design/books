// Exercise the visible entry against the actual browser URL and locale.
export async function verifyMyCoachEntry(page, expect, destination, locale) {
  await expect(page).toHaveURL(destination)
  const catalog = page.locator('[data-my-coach-catalog]')
  await expect(catalog).toHaveCount(1)
  await expect(catalog).toHaveAttribute('lang', locale)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(catalog.locator('h1#my-coach-heading')).toHaveText('My Coach')
  await expect(catalog.locator('[data-my-coach-hero]')).toBeVisible()
  await expect(catalog.locator('[data-my-coach-hero-start]')).toBeVisible()
  await expect(catalog.locator('[data-my-coach-rail]')).toBeVisible()
  await expect(catalog.locator('[data-my-coach-hero] video')).toHaveCount(0)
  await expect(page.locator('[data-video-slot="home-intro"], [data-video-slot="home-presentation"]')).toHaveCount(0)
}
