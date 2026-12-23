import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { config } from '../src/config';
import { gotoRoute } from './helpers';

const PLAN_URL = 'https://anoopibrampur.github.io/first-hour/#/recover';
const IN = 96; // CSS pixels per inch
const pagesOf = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;

// Width of the printable area, in CSS pixels: the page minus 0.4 inch margins on each side.
const LETTER = { width: Math.round(7.7 * IN), height: Math.round(10.2 * IN) };
const A4 = { width: Math.round((8.2677 - 0.8) * IN), height: Math.round((11.6929 - 0.8) * IN) };

async function openDesk(page: Page) {
  await gotoRoute(page, '/front-desk');
  await expect(page.getByTestId('desk-sheet')).toBeVisible();
}

async function printAt(page: Page, width: number, height = 1056) {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ media: 'print' });
}

/** Takes a picture of the code, turns it into pixels in the page, and reads it with jsQR. */
async function scan(page: Page): Promise<string | null> {
  const png = await page.getByRole('img', { name: /QR code/ }).screenshot();
  const pixels = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return { width: data.width, height: data.height, data: Array.from(data.data) };
  }, png.toString('base64'));
  return jsQR(Uint8ClampedArray.from(pixels.data), pixels.width, pixels.height)?.data ?? null;
}

test('the config address ends the way a printed page needs', () => {
  expect(config.siteUrl).toBe('https://anoopibrampur.github.io/first-hour/');
});

test('prints on exactly one page, Letter and A4, with spare height on Letter', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await openDesk(page);
  await page.emulateMedia({ media: 'print' });
  expect(pagesOf(await page.pdf({ format: 'Letter', printBackground: false }))).toBe(1);
  expect(pagesOf(await page.pdf({ format: 'A4', printBackground: false }))).toBe(1);

  // Height of the sheet when laid out at the printable width. Other browsers set type a little taller.
  await printAt(page, LETTER.width, LETTER.height);
  const letter = await page.getByTestId('desk-sheet').evaluate((e) => e.getBoundingClientRect().height);
  expect(LETTER.height - letter).toBeGreaterThanOrEqual(0.4 * IN);
  await printAt(page, A4.width, A4.height);
  const a4 = await page.getByTestId('desk-sheet').evaluate((e) => e.getBoundingClientRect().height);
  expect(A4.height - a4).toBeGreaterThanOrEqual(0.4 * IN);
});

test('prints without the header, footer, heading, intro, buttons or the on-screen link', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await openDesk(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header')).toBeHidden();
  await expect(page.locator('footer')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'Open the plan here' })).toBeHidden();
  await expect(page.getByTestId('desk-sheet')).toBeVisible();
});

for (const width of [816, 794]) {
  test(`nothing runs past the page edge at ${width}px wide in print`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
    await openDesk(page);
    await printAt(page, width);
    const result = await page.getByTestId('desk-sheet').evaluate((sheet) => {
      const limit = document.documentElement.clientWidth;
      const outside: string[] = [];
      for (const el of [sheet, ...sheet.querySelectorAll('*')]) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > limit + 0.5 || r.left < -0.5)) outside.push(`${el.className || el.tagName}: ${Math.round(r.right)}`);
      }
      return { outside, scroll: document.documentElement.scrollWidth, limit };
    });
    expect(result.outside).toEqual([]);
    expect(result.scroll).toBeLessThanOrEqual(result.limit);
    // A phone number is never split across lines.
    const split = await page.locator('.desk-nowrap').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1).length);
    expect(split).toBe(0);
  });
}

test('the QR code opens the recovery plan when scanned, on paper', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await openDesk(page);
  await printAt(page, LETTER.width, LETTER.height);
  expect(await scan(page)).toBe(PLAN_URL);
});

test.use({ deviceScaleFactor: 3 });

test('the QR code opens the recovery plan when scanned, on screen', async ({ page }) => {
  await openDesk(page);
  expect(await scan(page)).toBe(PLAN_URL);
});

test('on paper: type sizes, writing lines and code size', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await openDesk(page);
  await printAt(page, LETTER.width, LETTER.height);
  const m = await page.getByTestId('desk-sheet').evaluate((sheet) => {
    const px = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
    const sizes = (sel: string) => [...sheet.querySelectorAll(sel)].map(px);
    // Every element that holds its own text.
    const small = [...sheet.querySelectorAll('*')]
      .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .map((e) => ({ name: e.className.toString() || e.tagName, size: px(e) }));
    const rows = [...sheet.querySelectorAll('.desk-line')].map((e) => {
      const r = e.getBoundingClientRect();
      // The label's own line box: the room below it is what is left empty for writing.
      const t = e.querySelector('.desk-line-label')!.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, width: r.width, labelBottom: t.bottom, labelLeft: t.left };
    });
    const form = getComputedStyle(sheet.querySelector('.desk-lines')!);
    const qr = sheet.querySelector('svg')!.getBoundingClientRect();
    const colors = [...sheet.querySelectorAll('*')].map((e) => getComputedStyle(e).color);
    const urgent = getComputedStyle(sheet.querySelector('.desk-urgent')!);
    return {
      actions: sizes('.desk-action'),
      details: sizes('.desk-detail'),
      small,
      rows,
      form: [form.borderTopWidth, form.borderRightWidth, form.borderBottomWidth, form.borderLeftWidth, form.borderTopColor],
      qr: qr.width,
      qrHeight: qr.height,
      colors: [...new Set(colors)],
      urgentBorder: [urgent.borderTopWidth, urgent.borderTopColor],
    };
  });
  const pt = (n: number) => (n * 72) / IN;
  expect(m.actions).toHaveLength(10);
  for (const s of m.actions) expect(pt(s)).toBeGreaterThanOrEqual(12.99);
  for (const s of m.details) expect(pt(s)).toBeGreaterThanOrEqual(11.49);
  for (const s of m.small) expect(pt(s.size), s.name).toBeGreaterThanOrEqual(9.99);

  // Our contacts is a ruled form: each label inside its own row with empty room below it.
  expect(m.rows).toHaveLength(6);
  for (const r of m.rows) {
    expect(r.width).toBeGreaterThanOrEqual(2.2 * IN);
    expect(r.bottom - r.labelBottom).toBeGreaterThanOrEqual(0.26 * IN);
    expect(r.labelLeft - r.left).toBeGreaterThanOrEqual(3);
  }
  for (let i = 1; i < m.rows.length; i++) expect(m.rows[i]!.top - m.rows[i - 1]!.top).toBeGreaterThanOrEqual(0.3 * IN);
  for (const w of m.form.slice(0, 4)) expect(parseFloat(w)).toBeGreaterThanOrEqual(1);
  expect(m.form[4]).toBe('rgb(0, 0, 0)');

  expect(m.qr).toBeGreaterThanOrEqual(1.3 * IN);
  expect(m.qrHeight).toBeGreaterThanOrEqual(1.3 * IN);
  expect(m.colors).toEqual(['rgb(0, 0, 0)']);
  expect(parseFloat(m.urgentBorder[0]!)).toBeGreaterThanOrEqual(2 * (IN / 72));
  expect(m.urgentBorder[1]).toBe('rgb(0, 0, 0)');
});

/** Every step shows its number in a hanging left column, with room for "10." inside the sheet. */
async function expectNumbersShow(page: Page, black = false) {
  const m = await page.getByTestId('desk-sheet').evaluate((sheet) => {
    const sheetLeft = sheet.getBoundingClientRect().left;
    const canvas = document.createElement('canvas').getContext('2d')!;
    return [...sheet.querySelectorAll('.desk-steps > li')].map((li, i) => {
      const marker = getComputedStyle(li, '::marker');
      canvas.font = `${marker.fontWeight} ${marker.fontSize} ${marker.fontFamily}`;
      const ol = getComputedStyle(li.parentElement!);
      const markerColor = marker.color;
      return {
        n: i + 1,
        type: getComputedStyle(li).listStyleType,
        weight: parseInt(marker.fontWeight, 10),
        needs: canvas.measureText('10.').width,
        padding: parseFloat(ol.paddingLeft),
        room: li.getBoundingClientRect().left - sheetLeft,
        display: getComputedStyle(li).display,
        markerColor,
      };
    });
  });
  expect(m).toHaveLength(10);
  for (const s of m) {
    expect(s.type, `step ${s.n}`).toBe('decimal');
    expect(s.display).toBe('list-item');
    expect(s.weight).toBeGreaterThanOrEqual(700);
    if (black) expect(s.markerColor, `step ${s.n} number colour`).toBe('rgb(0, 0, 0)');
    expect(s.padding, `step ${s.n} padding`).toBeGreaterThanOrEqual(s.needs + 4);
    expect(s.room, `step ${s.n} room`).toBeGreaterThanOrEqual(s.needs + 4);
  }
}

test('step numbers 1 to 10 show on screen', async ({ page }) => {
  await openDesk(page);
  await expectNumbersShow(page);
});

test('step numbers 1 to 10 show on paper', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await openDesk(page);
  await printAt(page, LETTER.width, LETTER.height);
  await expectNumbersShow(page, true);
});

test('the report contacts sit inside the last step, close to their labels', async ({ page }, info) => {
  await openDesk(page);
  if (info.project.name === 'desktop') await printAt(page, LETTER.width, LETTER.height);
  const m = await page.getByTestId('desk-sheet').evaluate((sheet) => {
    const last = [...sheet.querySelectorAll('.desk-steps')].at(-1)!.lastElementChild!;
    const reports = last.querySelector('.desk-reports')!;
    const action = last.querySelector('.desk-action')!.getBoundingClientRect();
    const rows = [...reports.querySelectorAll('.desk-report')].map((r) => {
      const l = r.querySelector('.desk-report-label')!.getBoundingClientRect();
      const b = r.querySelector('.desk-report-body')!.getBoundingClientRect();
      return { labelLeft: l.left, labelTop: l.top, bodyLeft: b.left, bodyTop: b.top };
    });
    return { actionLeft: action.left, left: reports.getBoundingClientRect().left, rows, text: reports.textContent };
  });
  expect(m.rows).toHaveLength(3);
  expect(Math.abs(m.left - m.actionLeft)).toBeLessThan(1);
  for (const r of m.rows) {
    if (info.project.name === 'desktop') {
      expect(r.bodyLeft - r.labelLeft).toBeLessThanOrEqual(1.9 * IN);
      expect(Math.abs(r.bodyTop - r.labelTop)).toBeLessThan(4);
    } else {
      expect(r.bodyTop).toBeGreaterThan(r.labelTop); // on phones the label sits above
    }
  }
  expect(m.text).toContain('10 a.m. to 6 p.m. Eastern');
});

test('the typed address never breaks at its hyphen', async ({ page }) => {
  await openDesk(page);
  const rects = await page.locator('.desk-address .desk-nowrap').evaluate((e) => e.getClientRects().length);
  expect(rects).toBe(1);
  const last = await page.locator('.desk-address').evaluate((e) => {
    const r = document.createRange();
    r.selectNodeContents(e);
    return [...r.getClientRects()].length;
  });
  expect(last).toBeGreaterThan(0);
});

test('the sheet is one copy, and the first step is 911', async ({ page }) => {
  await openDesk(page);
  await expect(page.getByTestId('desk-sheet')).toHaveCount(1);
  await expect(page.locator('.desk-steps > li')).toHaveCount(10);
  await expect(page.locator('.desk-steps > li').first()).toContainText('call 911 first');
});

test('opening the page makes no request that leaves it', async ({ page }) => {
  const seen: string[] = [];
  page.on('request', (r) => seen.push(r.url()));
  await openDesk(page);
  const origin = new URL(page.url()).origin;
  const outside = seen.filter((u) => !u.startsWith(origin) && !u.startsWith('blob:') && !u.startsWith('data:'));
  expect(outside).toEqual([]);
});

test('both links lead to the sheet, and the on-screen link goes to the plan', async ({ page }) => {
  await gotoRoute(page, '/staff');
  await page.getByRole('link', { name: 'Front-desk sheet' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Front-desk sheet' })).toBeVisible();
  expect(page.url()).toContain('#/front-desk');

  await gotoRoute(page, '/communities');
  await page.getByRole('link', { name: 'See the front-desk sheet' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Front-desk sheet' })).toBeVisible();

  await page.getByRole('link', { name: 'Open the plan here' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
});

test('the print button asks the browser to print', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => {
      (window as unknown as { printed: number }).printed += 1;
    };
  });
  await openDesk(page);
  await page.getByRole('button', { name: 'Print this sheet' }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
});
