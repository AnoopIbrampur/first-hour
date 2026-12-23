import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousA11yIssues, gotoRoute, startCheck } from './helpers';

const SCAM =
  'Your Amazon account is locked. Buy gift cards and read me the numbers today. Do not tell your bank. http://amaz0n-help.example.com/verify Call 555-123-4567 now.';
const GENUINE = 'Your one-time code is 482913. It expires in 10 minutes. Do not share it with anyone.';
const CALL =
  'The caller said he was from the IRS and I owe back taxes and must pay with gift cards today or be arrested';

async function submit(page: Page, text: string, button = 'Check this message') {
  await page.getByRole('textbox').fill(text);
  await page.getByRole('button', { name: button }).click();
}

const resultHeading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });

test('a scam message gets High risk with reasons, quotes and focus on the result', async ({ page }) => {
  await startCheck(page);
  await expectNoSeriousA11yIssues(page);
  await submit(page, SCAM);
  const heading = resultHeading(page, 'High risk');
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.locator('blockquote q').first()).toBeVisible();
  expect(await page.locator('blockquote').count()).toBeLessThanOrEqual(4);
  await expect(page.getByRole('heading', { level: 3, name: 'How to check for yourself' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'I already clicked, replied or paid' })).toHaveAttribute('href', '#/recover');
  await expect(page.getByRole('button', { name: 'Check something else' })).toBeVisible();
  await expect(page.getByText('This tool looks for known warning signs. It can miss things.')).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test('the link in a message is shown but cannot be clicked, and phone numbers are not links', async ({ page }) => {
  await startCheck(page);
  await submit(page, SCAM);
  await resultHeading(page, 'High risk').waitFor();
  await expect(page.getByText('http://amaz0n-help.example.com/verify', { exact: true })).toBeVisible();
  await expect(page.locator('main a[href*="amaz0n"]')).toHaveCount(0);
  // The only phone link is the one for 911. Numbers in the message are never links.
  const tels = await page.locator('main a[href^="tel:"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(tels.every((h) => h === 'tel:911')).toBe(true);
  await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
  await expect(page.locator('meta[name="format-detection"]')).toHaveAttribute('content', 'telephone=no');
});

test('a delivered one-time code says No warning signs found, not safe', async ({ page }) => {
  await startCheck(page);
  await submit(page, GENUINE);
  const heading = resultHeading(page, 'No warning signs found');
  await expect(heading).toBeFocused();
  await expect(page.getByRole('main')).not.toContainText(/\b(safe|legitimate|verified)\b/i);
  await expectNoSeriousA11yIssues(page);
});

test('a call description gets its own label and button', async ({ page }) => {
  await startCheck(page);
  await page.getByRole('radio', { name: 'A phone call or visit' }).check();
  await expect(page.getByLabel('Describe what the caller said and asked for')).toBeVisible();
  await submit(page, CALL, 'Check this call');
  await expect(resultHeading(page, 'High risk')).toBeVisible();
});

test('an empty check shows an error and puts focus in the field', async ({ page }) => {
  await startCheck(page);
  await page.getByRole('button', { name: 'Check this message' }).click();
  await expect(page.getByRole('textbox')).toBeFocused();
  await expect(page.getByText(/Paste the message you want to check/)).toBeVisible();
  await expect(page.locator('h2')).toHaveCount(0);
  await expectNoSeriousA11yIssues(page);
});

test('text that is not English says we could not judge it', async ({ page }) => {
  await startCheck(page);
  await submit(page, 'Hola, necesito que me envíes dinero por favor hoy mismo gracias amigo');
  const heading = resultHeading(page, 'We could not judge this');
  await expect(heading).toBeFocused();
  await expect(page.getByText(/only read English/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'How to check for yourself' })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test('a very long message still gives a result, and the text stays for editing', async ({ page }) => {
  await startCheck(page);
  const long = `${GENUINE} `.repeat(400);
  await submit(page, long);
  await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
  await expect(page.getByText(/It can miss things/)).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('button', { name: 'Change what I wrote' }).click();
  await expect(page.getByRole('textbox')).toHaveValue(long);
  await page.getByRole('button', { name: 'Check this message' }).click();
  await page.getByRole('button', { name: 'Check something else' }).click();
  // The danger question is asked again before the empty form.
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('');
});

test('a 300-character link does not make the page scroll sideways at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await startCheck(page);
  const url = `https://amaz0n-help.example.com/${'a1b2c3d4e5'.repeat(28)}`;
  expect(url.length).toBeGreaterThanOrEqual(300);
  await submit(page, `Your Amazon account is locked. Buy gift cards today. Do not tell your bank. ${url}`);
  await expect(resultHeading(page, 'High risk')).toBeVisible();
  await expect(page.getByText(url, { exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expectNoSeriousA11yIssues(page);
});

test('checking makes no network request and nothing is stored or put in the URL', async ({ page }) => {
  await startCheck(page);
  const marker = 'UNIQUEMARKER7731';
  const origin = new URL(page.url()).origin;
  const seen: { url: string; body: string | null }[] = [];
  page.on('request', (r) => seen.push({ url: r.url(), body: r.postData() }));
  await submit(page, `Your Amazon account is locked. Buy gift cards today. ${marker} Do not tell your bank.`);
  await resultHeading(page, 'High risk').waitFor();
  await page.waitForTimeout(500);
  expect(seen.filter((r) => r.url.includes(marker) || (r.body ?? '').includes(marker))).toEqual([]);
  expect(seen.filter((r) => !r.url.startsWith(origin))).toEqual([]);
  // Only the site's own static files may load after the page is open (such as a lazy chunk).
  for (const r of seen) {
    expect(r.body).toBeNull();
    expect(new URL(r.url).search).toBe('');
    expect(new URL(r.url).pathname).toMatch(/^\/(assets\/.*|[^/]*\.(js|css|woff2?|svg|ico|png))$/);
  }
  expect(page.url()).not.toContain(marker);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(stored).not.toContain(marker);
});

test('every result shows the 911 line under the heading, before the next step, as a 48px link', async ({ page }) => {
  for (const text of [SCAM, GENUINE, 'Hola, necesito que me envíes dinero por favor hoy mismo gracias amigo']) {
    await page.goto('/#/');
    await startCheck(page);
    await submit(page, text);
    const heading = page.getByRole('heading', { level: 2 });
    await expect(heading).toBeVisible();
    const line = page.getByText('If someone is threatening or hurting you, will not leave, or might hurt themselves,');
    await expect(line).toBeVisible();
    const link = line.getByRole('link', { name: 'call 911' });
    await expect(link).toHaveAttribute('href', 'tel:911');
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(47.5);
    const [h, l, next] = await Promise.all([
      heading.boundingBox(),
      line.boundingBox(),
      page.locator('section p.text-2xl').boundingBox(),
    ]);
    expect(l!.y).toBeGreaterThan(h!.y);
    expect(next!.y).toBeGreaterThan(l!.y);
    await expectNoSeriousA11yIssues(page);
  }
});

test('a threat message is not left without the 911 line, and 911 is not repeated', async ({ page }) => {
  await startCheck(page);
  await submit(page, 'Someone is coming to my door today to take my gold and said he will hurt me if I tell anyone.');
  await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: /911/ })).toHaveCount(1);
});

test('a very long message says so', async ({ page }) => {
  await startCheck(page);
  await submit(page, `${GENUINE} `.repeat(400));
  await expect(page.getByText('This is very long, so we may have missed something in it.')).toBeVisible();
});

test('the danger question comes first, and No goes to the form with focus on its first choice', async ({ page }) => {
  await gotoRoute(page, '/check');
  await expect(page.getByRole('heading', { level: 1, name: 'Check something suspicious' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeVisible();
  for (const name of ['Yes', 'I am not sure', 'No, go to the check']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(55.5);
  }
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'No, go to the check' }).click();
  await expect(page.getByRole('radio', { name: 'A message or email' })).toBeFocused();
  await expect(page.getByText('If someone is threatening or hurting you')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeVisible();
});

test('Yes shows the 911 panel, continuing gives a result that still says call 911 first', async ({ page }) => {
  await gotoRoute(page, '/check');
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Call 911 now.' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Call 911', exact: true })).toHaveAttribute('href', 'tel:911');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeFocused();
  await page.getByRole('button', { name: 'I am not sure' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'If you think someone could be hurt, call 911.' })).toBeFocused();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to the check' }).click();
  await submit(page, SCAM);
  await expect(resultHeading(page, 'High risk')).toBeFocused();
  const notice = page.getByTestId('danger-notice');
  await expect(notice).toContainText('You said someone is in danger. Call 911 first.');
  expect((await notice.getByRole('link').boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(47.5);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('button', { name: 'Change what I wrote' }).click();
  await expect(page.getByRole('textbox')).toHaveValue(SCAM);
  await page.getByRole('button', { name: 'Check this message' }).click();
  await page.getByRole('button', { name: 'Check something else' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeFocused();
});
