import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { routes } from './helpers';

test.beforeEach(({ browserName }, testInfo) => {
  testInfo.annotations.push({ type: 'browser', description: browserName });
  test.skip(testInfo.project.name !== 'desktop', 'sizes do not depend on the screen');
});

/** Bytes of script and style a first visit downloads, compressed the way a server would. */
async function firstLoad(page: import('@playwright/test').Page, route: string) {
  const files: { path: string; gz: number }[] = [];
  const pending: Promise<void>[] = [];
  page.on('response', (res) => {
    const url = new URL(res.url());
    if (url.pathname.includes('/ocr/')) return;
    if (!/\.(js|css)$/.test(url.pathname)) return;
    pending.push(
      res.body().then((b) => {
        files.push({ path: url.pathname, gz: gzipSync(b).length });
      }),
    );
  });
  await page.goto(`/#${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForLoadState('networkidle');
  await Promise.all(pending);
  const js = files.filter((f) => f.path.endsWith('.js')).reduce((n, f) => n + f.gz, 0);
  const css = files.filter((f) => f.path.endsWith('.css')).reduce((n, f) => n + f.gz, 0);
  return { js, css };
}

test('first load of every route stays small (gzip, OCR excluded)', async ({ browser }) => {
  const rows: string[] = [];
  // The tour's stops load the real pages, so each is held to the same limit.
  for (const route of [...routes, '/demo/plan', '/demo/check', '/demo/staff', '/demo/front-desk']) {
    const context = await browser.newContext();
    const { js, css } = await firstLoad(await context.newPage(), route);
    await context.close();
    rows.push(`${route.padEnd(14)} js ${(js / 1000).toFixed(1)} kB   css ${(css / 1000).toFixed(1)} kB`);
    expect(js, `${route} script`).toBeLessThan(145_000);
    expect(css, `${route} style`).toBeLessThan(20_000);
  }
  console.log(`gzip sizes per route:\n${rows.join('\n')}`);
});

test('the page does not download the reader until a screenshot is chosen', async ({ page }) => {
  const seen: string[] = [];
  page.on('request', (r) => seen.push(new URL(r.url()).pathname));
  await page.goto('/#/check');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForLoadState('networkidle');
  expect(seen.filter((p) => p.includes('/ocr/') || /tesseract/i.test(p))).toEqual([]);
});

test('the main font is preloaded', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('link[rel="preload"][as="font"]');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('href', /atkinson-hyperlegible-next-latin-wght-normal.*\.woff2$/);
  await expect(link).toHaveAttribute('crossorigin', '');
});
