import { test, expect } from '@playwright/test';

const routes = ['home', 'about', 'products', 'wishlist', 'recommendations', 'creations', 'quotes', 'projects', 'writings'];
for (const width of [375, 768, 1024, 1440]) {
  test(`all routes render without overflow or runtime errors at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const route of routes) {
      await page.goto(`/#/${route === 'home' ? '' : route}`);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      await page.waitForTimeout(350);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.locator('main').innerText()).not.toBe('');
    }
    expect(errors).toEqual([]);
  });
}
test('section cards support keyboard navigation and browser history', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('a[href="#/about"]');
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/about/);
  await page.goBack();
  await expect(page.locator('.hero-bio h1')).toHaveText('Dan Truong');
  await page.goto('/#/projects');
  await expect(page.locator('main')).toContainText("Things");
});
test('mobile menu dismisses with Escape, restores focus, and closes after navigation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Open navigation menu' });
  await toggle.click();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/#\/about/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});
test('theme persists; audio controls and quote rotation remain usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle theme mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTitle('Play Lofi', { exact: true }).click();
  await expect(page.getByTitle('Pause Lofi', { exact: true })).toBeVisible();
  await page.getByTitle('Mute', { exact: true }).click();
  await expect(page.getByTitle('Unmute', { exact: true })).toBeVisible();
  await page.getByTitle('Next Track', { exact: true }).click();
  await page.getByTitle('Pause Lofi', { exact: true }).click();
  await page.getByTitle('Rotate favorite quote').click();
  await expect(page.locator('.hero-intro')).toContainText('favorite saying');
});
test('home images load and screenshots cover both themes and sizes', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
    });
    expect(await page.locator('main img').evaluateAll(images => images.every(img => img.naturalWidth > 0))).toBe(true);
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => document.documentElement.classList.toggle('dark', theme === 'dark'), theme);
      // Reveal below-fold cards before taking a full-page screenshot.
      for (const card of await page.locator('.cozy-link').all()) await card.scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: `artifacts/after-${width}-${theme}.png`, fullPage: true });
    }
  }
});

test('skip link keeps the current route and focuses main content', async ({ page }) => {
  await page.goto('/#/about');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/about/);
  await expect(page.locator('main')).toBeFocused();
});

test('garden animates, pauses, and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const garden = page.locator('.pixel-garden canvas');
  await garden.scrollIntoViewIfNeeded();
  const pixels = () => garden.evaluate(canvas => canvas.toDataURL());
  const first = await pixels();
  await page.waitForTimeout(250);
  expect(await pixels()).not.toBe(first);
  await page.getByRole('button', { name: 'Pause garden animation' }).click();
  await page.waitForTimeout(100);
  const paused = await pixels();
  await page.waitForTimeout(250);
  expect(await pixels()).toBe(paused);
  await page.getByRole('button', { name: 'Resume garden animation' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.garden-pause')).toHaveCount(0);
  await page.waitForTimeout(100);
  const still = await pixels();
  await page.waitForTimeout(250);
  expect(await pixels()).toBe(still);
});

test('pixel scenes follow playback, theme, keyboard focus, and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const record = page.locator('.cafe-record');
  await expect(record).toHaveCSS('animation-play-state', 'paused');
  await page.getByTitle('Play Lofi', { exact: true }).click();
  await expect(record).toHaveCSS('animation-play-state', 'running');
  await page.getByTitle('Pause Lofi', { exact: true }).click();
  await expect(record).toHaveCSS('animation-play-state', 'paused');
  await expect(page.locator('.card-pixel-scene')).toHaveCount(6);
  const products = page.locator('.cozy-link--products');
  await page.keyboard.press('Tab');
  await products.focus();
  await expect(products.locator('.sprite-lamp-glow')).toHaveCSS('opacity', '0.45');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/products/);
  const lamp = page.locator('.footer-lamp-light');
  await expect(lamp).toHaveCSS('fill', 'rgb(201, 190, 161)');
  await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
  await expect(lamp).toHaveCSS('fill', 'rgb(247, 215, 140)');
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(record).toHaveCSS('animation-name', 'none');
});

test('forest lo-fi starts on demand and never overlaps the site player', async ({ page }) => {
  await page.goto('/');
  const track = page.locator('audio[src="audio/forest-lofi.mp3"]');
  const play = page.getByRole('button', { name: 'Play forest lo-fi' });
  const pause = page.getByRole('button', { name: 'Pause forest lo-fi' });
  const radio = page.getByTitle('Play Lofi', { exact: true });
  await expect(track).toHaveJSProperty('paused', true);
  await expect(track).toHaveJSProperty('loop', true);
  await play.click();
  await expect(pause).toBeVisible();
  await expect.poll(() => track.evaluate(a => a.currentTime)).toBeGreaterThan(0);
  await pause.click();
  await expect(track).toHaveJSProperty('paused', true);
  await radio.click();
  await expect(page.getByTitle('Pause Lofi', { exact: true })).toBeVisible();
  await play.click();
  await expect(radio).toBeVisible();
  await expect(track).toHaveJSProperty('paused', false);
  await radio.click();
  await expect(track).toHaveJSProperty('paused', true);
  await play.click();
  await expect(track).toHaveJSProperty('paused', false);
  await page.getByRole('button', { name: 'About', exact: true }).click();
  await expect(track).toHaveCount(0);
});
