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
  await page.getByRole('button', { name: 'Play Lofi' }).click();
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/#\/about/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await page.getByRole('button', { name: 'Pause Lofi' }).click();
  await expect(page.locator('audio')).toHaveJSProperty('paused', true);
});
test('theme persists and Home keeps only the bio and scrapbook above the cozy corner', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle theme mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('.hero-bio')).toBeVisible();
  await expect(page.locator('.hero-scrapbook')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/cozy lofi piano|favorite saying|lofi beats & warm coffee/i);
  await page.goto('/#/quotes');
  await expect(page.getByPlaceholder('Search quotes by text, author, or keyword...')).toBeVisible();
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

test('pixel scenes follow theme, keyboard focus, and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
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
  await expect(page.locator('.sprite-book').first()).toHaveCSS('transform', 'none');
});

test('the forest loop continues across tabs and the navbar controls the same track', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto('/');
  const track = page.locator('audio[src="audio/forest-lofi.mp3"]');
  const time = () => track.evaluate(a => a.currentTime);
  await expect(track).toHaveJSProperty('paused', true);
  await expect(track).toHaveJSProperty('loop', false);
  await page.getByRole('button', { name: 'Play forest lo-fi' }).click();
  await expect(page.getByRole('button', { name: 'Pause forest lo-fi' })).toBeVisible();
  await expect(page.locator('.eq-bar')).toHaveCount(3);
  await expect.poll(time).toBeGreaterThan(0);
  const before = await time();
  await page.getByRole('button', { name: 'About', exact: true }).click();
  await expect(page.locator('main')).toContainText('Quick Facts');
  await expect(page.locator('audio')).toHaveCount(1);
  await expect(track).toHaveJSProperty('paused', false);
  await expect.poll(time).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Pause Lofi', exact: true }).click();
  await expect(track).toHaveJSProperty('paused', true);
  await page.getByRole('button', { name: 'Play Lofi', exact: true }).click();
  await page.goBack();
  await page.getByRole('button', { name: 'Pause forest lo-fi' }).click();
  await expect(track).toHaveJSProperty('paused', true);
});

test('wheel zoom changes the SF map scale in both directions without scrolling the page', async ({ page }) => {
  await page.goto('/#/recommendations');
  const map = page.locator('.leaflet-container');
  const scale = () => map.locator('.custom-map-pin').evaluateAll(pins => {
    const [a, b] = pins.map(pin => pin.getBoundingClientRect());
    return Math.hypot(a.x - b.x, a.y - b.y);
  });
  await map.hover();
  const initial = await scale();
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, -100);
  await expect.poll(scale).toBeGreaterThan(initial * 1.1);
  await expect(map).not.toHaveClass(/leaflet-zoom-anim/);
  await page.mouse.wheel(0, 100);
  await expect.poll(scale).toBeLessThan(initial * 1.05);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
});

test('phone shortcuts preserve audio and let swipes pass over the map', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.goto('/');
  const quick = page.getByRole('navigation', { name: 'Quick navigation' });
  await quick.getByLabel('Background music').tap();
  await quick.getByText('SF Guide').tap();
  const map = page.locator('.leaflet-container');
  await expect(map).toBeVisible();
  await expect(map).not.toHaveClass(/leaflet-touch-drag/);
  await page.getByText('Move map', { exact: true }).tap();
  await expect(map).toHaveClass(/leaflet-touch-drag/);
  await page.getByText('Done moving').tap();
  await expect(map).not.toHaveClass(/leaflet-touch-drag/);
  await expect(page.locator('audio')).toHaveJSProperty('paused', false);
  await quick.getByLabel('Background music').tap();
  await expect(page.locator('audio')).toHaveJSProperty('paused', true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(quick).toBeHidden();
  await expect(map).toHaveClass(/leaflet-touch-drag/);
  await page.close();
});

test('playlist advances, shuffles and repeats the selected song', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Lo-fi playlist' });
  const audio = page.locator('audio');
  await trigger.click();
  await page.getByText('Rain on Cedar', { exact: true }).click();
  await expect(audio).toHaveAttribute('src', /rain-on-cedar/);
  await expect.poll(() => audio.evaluate(a => a.currentTime)).toBeGreaterThan(0);
  await audio.evaluate(a => { a.currentTime = a.duration - 0.15; });
  await expect(audio).toHaveAttribute('src', /golden-hour/);
  await page.getByRole('button', { name: 'Shuffle' }).click();
  await page.getByRole('button', { name: 'Next track' }).click();
  await expect(audio).not.toHaveAttribute('src', /golden-hour/);
  await page.getByRole('button', { name: 'Repeat track' }).click();
  await expect(audio).toHaveJSProperty('loop', true);
  await expect(page.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
