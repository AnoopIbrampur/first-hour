import { expect, test, type Page } from '@playwright/test';
import { config } from '../src/config';
import { expectNoSeriousA11yIssues, gotoRoute } from './helpers';

const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click();

interface Case {
  safety?: string;
  events: string[];
  payments?: string[];
  when?: string;
  helper?: string;
}

/** Answers the questions on screen, in order, and ends on the plan. */
async function answerAll(page: Page, c: Case) {
  await gotoRoute(page, '/recover');
  await page.getByRole('radio', { name: c.safety ?? 'Neither' }).check();
  await next(page);
  for (const e of c.events) await page.getByRole('checkbox', { name: e }).check();
  if (c.events.length === 0) await page.getByRole('checkbox', { name: 'None of these' }).check();
  await next(page);
  if (c.payments) {
    for (const p of c.payments) await page.getByRole('checkbox', { name: p }).check();
    await next(page);
  }
  await page.getByRole('radio', { name: c.when ?? 'Earlier today' }).check();
  await next(page);
  await page.getByRole('radio', { name: c.helper ?? 'Staff' }).check();
  await next(page);
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeVisible();
}

const typical: Case = {
  events: ['Gave someone access to a computer or phone', 'Shared a password', 'Sent money, or money was taken'],
  payments: ['Gift card'],
};

const big: Case = {
  events: [
    'Gave someone access to a computer or phone',
    'Shared a password',
    'Shared a Social Security or Medicare number',
    'Sent money, or money was taken',
  ],
  payments: ['Gift card', 'Bank transfer, Zelle, or wire'],
};

test('several events make one plan with a single bank call, and ticks survive a reload', async ({ page }) => {
  await answerAll(page, big);

  const bank = page.getByRole('heading', { level: 3, name: /call your bank or card company/i });
  await expect(bank).toHaveCount(1);
  await expect(page.getByText(/\d+ of \d+ steps done/)).toHaveText(/^0 of \d+ steps done$/);

  // Numbers run on across the groups.
  const items = page.locator('ol > li[data-step]');
  const count = await items.count();
  expect(count).toBeGreaterThan(8);
  const starts = await page.locator('section ol').evaluateAll((ols) => ols.map((o) => o.getAttribute('start')));
  expect(starts[0]).toBe('1');
  expect(Number(starts[1])).toBeGreaterThan(1);

  await page.getByRole('checkbox', { name: /^Done: Call your bank or card company/ }).check();
  await expect(page.getByText(/^1 of \d+ steps done$/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^Done: Call your bank or card company/ })).toBeChecked();
  await expect(page.getByText(/^1 of \d+ steps done$/)).toBeVisible();

  // Every step shows an official source line with a checked date.
  const sources = page.locator('li[data-step]').first().getByText(/^Sources?: /);
  await expect(sources.first()).toContainText('Checked December 22, 2026');
  const link = sources.first().getByRole('link').first();
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAccessibleName(/^[A-Za-z .]+: .+ \(opens a new tab\)$/);
  // One line per step.
  for (const li of await page.locator('li[data-step]').all()) {
    await expect(li.getByText(/^Sources?: /)).toHaveCount(1);
  }

  // A script opens and shows its blanks.
  await page.getByText('Show what to say').first().click();
  await expect(page.getByText('Before you hang up, ask:').first()).toBeVisible();
});

test('the danger path shows Call 911 first, and the plan starts with it', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await page.getByRole('radio', { name: 'Someone is in danger or being threatened' }).check();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Call 911 now.');
  await expect(alert.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911');
  await expect(alert).toContainText('Come back to this page when everyone is safe.');
  await next(page);
  await page.getByRole('checkbox', { name: 'None of these' }).check();
  await next(page);
  await page.getByRole('radio', { name: 'Within the last hour' }).check();
  await next(page);
  await page.getByRole('radio', { name: 'Staff' }).check();
  await next(page);
  const first = page.locator('li[data-step]').first();
  await expect(first).toHaveAttribute('data-step', 'call-911');
  await expect(first.getByRole('link', { name: /Call Emergency services: 911/ })).toHaveAttribute('href', 'tel:911');
});

test('still in contact tells the person to hang up', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await page.getByRole('radio', { name: 'They are on the phone or online with the scammer now' }).check();
  await expect(page.getByRole('alert')).toContainText('Hang up now. You do not have to explain.');
});

test('a question without an answer shows an error and moves focus to it', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await next(page);
  const error = page.locator('#question-error');
  await expect(error).toBeFocused();
  await expect(error).toContainText('Choose one answer');
  await expect(page.getByRole('group')).toHaveAttribute('aria-describedby', 'question-error');
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
});

test('the question count is honest, and browser Back goes back one question', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await expect(page.getByText('Question 1 of 5')).toBeVisible();
  await page.getByRole('radio', { name: 'Neither' }).check();
  await next(page);
  await expect(page.getByRole('heading', { level: 1, name: 'What happened?' })).toBeFocused();
  await page.getByRole('checkbox', { name: 'Clicked a link' }).check();
  await next(page);
  await expect(page.getByText('Question 3 of 4')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'When did it happen?' })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'What happened?' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Clicked a link' })).toBeChecked();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();

  // The Back button does the same.
  await page.getByRole('radio', { name: 'Neither' }).check();
  await next(page);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
});

test('a link to a later question without answers goes to question 1', async ({ page }) => {
  await page.goto('/#/recover?step=helper');
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
  await page.goto('/#/recover?step=plan');
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
});

test('the whole flow works with the keyboard only', async ({ page }) => {
  await gotoRoute(page, '/recover');
  // Radios: focus the group with Tab, choose with the arrow keys, submit with Enter.
  await page.getByRole('radio', { name: 'Someone is in danger or being threatened' }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Neither' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'What happened?' })).toBeFocused();

  // Checkboxes: Tab to the first, Space to tick, Enter to continue.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { name: 'Clicked a link' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'When did it happen?' })).toBeFocused();

  await page.getByRole('radio', { name: 'Within the last hour' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Who is using this page?' })).toBeFocused();
  await page.getByRole('radio', { name: 'The person it happened to' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeFocused();

  // Tab reaches a done box, and Space ticks it.
  const box = page.getByRole('checkbox', { name: /^Done: / }).first();
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
});

test('start over asks first when something is ticked, then clears', async ({ page }) => {
  await answerAll(page, { events: ['Clicked a link'] });
  await page.getByRole('button', { name: 'Start over' }).click();
  // Nothing ticked: no confirm.
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();

  await answerAll(page, { events: ['Clicked a link'] });
  await page.getByRole('checkbox', { name: /^Done: / }).first().check();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('button', { name: 'No, keep my plan' })).toBeVisible();
  await expect(page.getByText(/This clears your answers/)).toBeFocused();
  await page.getByRole('button', { name: 'No, keep my plan' }).click();
  await expect(page.getByRole('button', { name: 'Start over' })).toBeFocused();
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeVisible();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Yes, start over' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeFocused();
  await page.goto('/#/recover');
  await expect(page.getByRole('radio', { name: 'Neither' })).not.toBeChecked();
});

test('a tick is lost, with a note, when the step gains new details', async ({ page }) => {
  await answerAll(page, { events: ['Shared a password'] });
  const done = page.getByRole('checkbox', { name: /^Done: Call your bank or card company/ });
  await done.check();
  await expect(done).toBeChecked();
  await page.getByRole('button', { name: 'Change answers' }).click();
  await page.getByRole('radio', { name: 'Neither' }).check();
  await next(page);
  await page.getByRole('checkbox', { name: 'Shared card or bank details' }).check();
  await next(page);
  await page.getByRole('radio', { name: 'Earlier today' }).check();
  await next(page);
  await page.getByRole('radio', { name: 'Staff' }).check();
  await next(page);
  const bank = page.locator('li[data-step="call-bank"]');
  await expect(bank.getByText(/New details added/)).toBeVisible();
  await expect(bank.getByRole('checkbox')).not.toBeChecked();
  await bank.getByRole('checkbox').check();
  await expect(bank.getByText(/New details added/)).toHaveCount(0);
});

test('print: the typical case fits on one page, with the sheet showing', async ({ page }) => {
  await answerAll(page, typical);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('print-plan')).toBeVisible();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('contentinfo')).toBeHidden();
  await expect(page.getByRole('button')).toHaveCount(0);
  const text = await page.getByTestId('print-plan').innerText();
  expect(text).toMatch(/Sources: FTC \(consumer\.ftc\.gov/);
  expect(text).toContain('This is an early demo.');
  expect(text).toContain('consumer.ftc.gov/articles/avoiding-and-reporting-gift-card-scams');
  expect(text).not.toContain('Show what to say');

  const pdf = await page.pdf({ format: 'Letter', printBackground: true });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  expect(pages).toBe(1);
  const a4 = await page.pdf({ format: 'A4', printBackground: true });
  expect(a4.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0).toBe(1);
});

test('print: plans with three things to fix leave room to spare on Letter', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'paper does not depend on the screen size');
  await page.goto('/#/');
  await page.setViewportSize({ width: Math.floor(7.7 * 96), height: 979 });
  const cases = [
    { events: ['clicked_link', 'shared_password', 'sent_money'], payments: ['crypto'] },
    { events: ['shared_password', 'shared_card_bank', 'sent_money'], payments: ['crypto'] },
    { events: ['shared_password', 'shared_code', 'shared_ssn_medicare'], payments: [] },
    { events: ['shared_password', 'remote_access', 'sent_money'], payments: ['gift_card'] },
  ];
  for (const c of cases) {
    const answers = { safety: 'neither', when: 'within_hour', helper: 'staff', ...c };
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate((a) => {
      window.location.hash = '#/';
      sessionStorage.setItem('first-hour:recovery', JSON.stringify({ answers: a, done: [], sigs: {}, facts: {} }));
    }, answers);
    await expect(page.getByTestId('print-plan')).toHaveCount(0);
    await page.evaluate(() => void (window.location.hash = '#/recover?step=plan'));
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('print-plan')).toBeVisible();
    // Text wraps a little differently on each system, so one page is not enough: ask for two spare lines.
    const height = await page.getByTestId('print-plan').evaluate((e) => e.getBoundingClientRect().height);
    expect(10.2 * 96 - height, JSON.stringify(c)).toBeGreaterThan(36);
  }
});

test('print: a big case flows to more pages without clipping a step', async ({ page }) => {
  await answerAll(page, {
    safety: 'Someone is in danger or being threatened',
    events: [
      'Clicked a link',
      'Shared a password',
      'Shared a one-time code',
      'Gave someone access to a computer or phone',
      'Shared a Social Security or Medicare number',
      'Shared card or bank details',
      'Sent money, or money was taken',
    ],
    payments: [
      'Credit or debit card',
      'Bank transfer, Zelle, or wire',
      'Payment app, such as Venmo, Cash App, or PayPal',
      'Gift card',
      'Crypto',
      'Cash, gold, or check',
    ],
  });
  await page.emulateMedia({ media: 'print' });
  const pdf = await page.pdf({ format: 'Letter' });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  expect(pages).toBeGreaterThanOrEqual(1);
  expect(pages).toBeLessThanOrEqual(3);
  const clipped = await page.locator('.print-step').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width === 0).length);
  expect(clipped).toBe(0);
});

/** Every print element and every phone number must sit inside the page width. */
async function expectPrintInsidePage(page: Page, width: number, phones: string[]) {
  await page.setViewportSize({ width, height: 1056 });
  await page.emulateMedia({ media: 'print' });
  const result = await page.getByTestId('print-plan').evaluate((sheet) => {
    const limit = document.documentElement.clientWidth;
    const outside: string[] = [];
    for (const el of [sheet, ...sheet.querySelectorAll('*')]) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > limit + 0.5 || r.left < -0.5)) outside.push(`${el.className || el.tagName}: ${Math.round(r.right)}`);
    }
    return { outside, scroll: document.documentElement.scrollWidth, limit, text: sheet.textContent ?? '' };
  });
  expect(result.outside).toEqual([]);
  expect(result.scroll).toBeLessThanOrEqual(result.limit);
  for (const phone of phones) expect(result.text).toContain(phone);
  // Every phone number is a whole word inside the page, never split across lines.
  const split = await page.locator('.print-phones span').evaluateAll((spans) =>
    spans.filter((s) => s.getClientRects().length > 1).length,
  );
  expect(split).toBe(0);
}

const everything: Case = {
  events: [
    'Gave someone access to a computer or phone',
    'Shared a password',
    'Shared a Social Security or Medicare number',
    'Shared card or bank details',
    'Sent money, or money was taken',
  ],
  payments: ['Credit or debit card', 'Gift card', 'Bank transfer, Zelle, or wire'],
};

for (const width of [816, 794]) {
  for (const [name, c] of [['typical', typical], ['everything', everything]] as const) {
    test(`print: nothing runs off the page at ${width}px, ${name} case`, async ({ page }) => {
      await answerAll(page, c);
      await expectPrintInsidePage(page, width, ['1-800-847-2911', '1-888-537-5503']);
    });
  }
}

test('opening Something already happened with a finished plan says it is from earlier', async ({ page }) => {
  await answerAll(page, typical);
  // Right after finishing: no notice.
  await expect(page.getByText('This plan was started earlier on this device.')).toHaveCount(0);
  await page.getByRole('banner').getByRole('link', { name: config.appName }).click();
  await page.getByRole('main').getByRole('link', { name: /something already happened/i }).click();
  await expect(page.getByText('This plan was started earlier on this device.')).toBeVisible();
  // A reload drops the notice.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'What to do now' })).toBeVisible();
  await expect(page.getByText('This plan was started earlier on this device.')).toHaveCount(0);
  // From the header too, and the button starts a new plan.
  await page.getByRole('banner').getByRole('link', { name: 'Something already happened' }).click();
  await expect(page.getByText('This plan was started earlier on this device.')).toBeVisible();
  await page.getByRole('button', { name: 'Start a new plan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Is anyone in danger/ })).toBeVisible();
});

test('the report draft masks a card number and says so', async ({ page }) => {
  await answerAll(page, typical);
  await page.getByText('Add facts to the report (all optional)').click();
  await page.getByLabel('What happened, in a few sentences').fill('They asked for my card 4111 1111 1111 1111');
  const preview = page.getByLabel('Report draft preview');
  await expect(preview).toContainText('[card number hidden]');
  await expect(preview).not.toContainText('4111');
  await expect(page.getByRole('status').filter({ hasText: 'We hid what looks like a card number' })).toBeVisible();
  // The raw number is not kept in the tab's storage either.
  const stored = await page.evaluate(() => JSON.stringify({ ...window.sessionStorage }));
  expect(stored).not.toContain('4111');
  await expect(page.getByRole('link', { name: /Open ReportFraud\.ftc\.gov/ })).toHaveAttribute(
    'href',
    'https://reportfraud.ftc.gov/',
  );
  await expect(page.getByRole('link', { name: /Open IC3\.gov/ })).toHaveAttribute('href', 'https://www.ic3.gov/');
});

test('copy announces that it worked', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await answerAll(page, typical);
  await page.getByRole('button', { name: 'Copy this plan' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Copied' }).first()).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('recovery plan');
});

test('no serious accessibility issues on each question and the plan', async ({ page }) => {
  await gotoRoute(page, '/recover');
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('radio', { name: 'Someone is in danger or being threatened' }).check();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('radio', { name: 'Neither' }).check();
  await next(page);
  await expectNoSeriousA11yIssues(page);
  await next(page); // error state
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('checkbox', { name: 'Sent money, or money was taken' }).check();
  await next(page);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('checkbox', { name: 'Gift card' }).check();
  await next(page);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('radio', { name: 'Earlier today' }).check();
  await next(page);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('radio', { name: 'Staff' }).check();
  await next(page);
  await expectNoSeriousA11yIssues(page);
  await page.getByText('Show what to say').first().click();
  await page.getByText('Add facts to the report (all optional)').click();
  await page.getByLabel('What happened, in a few sentences').fill('card 4111 1111 1111 1111');
  await expectNoSeriousA11yIssues(page);
});

test('the plan does not scroll sideways at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await answerAll(page, big);
  await page.getByText('Show what to say').first().click();
  await page.getByText('Add facts to the report (all optional)').click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
