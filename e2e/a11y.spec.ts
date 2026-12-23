import { expect, test, type Page } from '@playwright/test';
import { expectWcagClean, gotoRoute, reachPlan, routes, startCheck } from './helpers';

const SCAM =
  'Your Amazon account is locked. Buy gift cards and read me the numbers today. Do not tell your bank. http://amaz0n-help.example.com/verify';
const PRIZE = 'Congratulations, you won a prize! Reply with your details to claim your reward today.';
const CODE = 'Your one-time code is 482913. It expires in 10 minutes. Do not share it with anyone.';
const SPANISH = 'Hola, necesito que me envíes dinero por favor hoy mismo gracias amigo';

async function check(page: Page, text: string) {
  await page.getByRole('textbox').fill(text);
  await page.getByRole('button', { name: 'Check this message' }).click();
  await page.getByRole('heading', { level: 2 }).waitFor();
}

const rowLink = (page: Page) =>
  page.locator('main a[href^="#/staff/"]:visible').filter({ hasNotText: /^(Add|Monthly|Back)/ }).first();

async function samples(page: Page) {
  await gotoRoute(page, '/staff');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await page.getByRole('status').filter({ hasText: 'Sample data added' }).waitFor();
}

/** Every page and major state. Each setup leaves the page in that state. */
const states: Record<string, (page: Page) => Promise<void>> = {
  home: (p) => gotoRoute(p, '/'),
  'not found': (p) => gotoRoute(p, '/not-a-page'),
  communities: (p) => gotoRoute(p, '/communities'),
  'front desk': (p) => gotoRoute(p, '/front-desk'),
  'demo start': (p) => gotoRoute(p, '/demo'),
  'demo plan': (p) => gotoRoute(p, '/demo/plan'),
  'demo check result': async (p) => {
    await gotoRoute(p, '/demo/check');
    await p.getByRole('button', { name: 'No, go to the check' }).click();
    await p.getByRole('button', { name: 'Check this message' }).click();
    await p.getByRole('heading', { level: 2, name: 'High risk' }).waitFor();
  },
  'demo staff': (p) => gotoRoute(p, '/demo/staff'),

  'check danger question': (p) => gotoRoute(p, '/check'),
  'check danger yes': async (p) => {
    await gotoRoute(p, '/check');
    await p.getByRole('button', { name: 'Yes', exact: true }).click();
    await p.getByRole('heading', { level: 2, name: 'Call 911 now.' }).waitFor();
  },
  'check form': (p) => startCheck(p),
  'check call form': async (p) => {
    await startCheck(p);
    await p.getByRole('radio', { name: 'A phone call or visit' }).check();
  },
  'check empty error': async (p) => {
    await startCheck(p);
    await p.getByRole('button', { name: 'Check this message' }).click();
  },
  'check high': async (p) => {
    await startCheck(p);
    await check(p, SCAM);
  },
  'check careful': async (p) => {
    await startCheck(p);
    await check(p, PRIZE);
  },
  'check none found': async (p) => {
    await startCheck(p);
    await check(p, CODE);
  },
  'check cannot judge': async (p) => {
    await startCheck(p);
    await check(p, SPANISH);
  },
  'check screenshot error': async (p) => {
    await startCheck(p);
    await p.getByLabel('Add a screenshot').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await p.getByRole('alert').waitFor();
  },
  'check screenshot reading': async (p) => {
    await p.route('**/ocr/eng.traineddata.gz', async (route) => {
      await new Promise((r) => setTimeout(r, 4000));
      await route.continue();
    });
    await startCheck(p);
    const shot = await p.context().newPage();
    await shot.setContent('<body style="margin:0;font:28px Arial;padding:24px">Your bank account is locked.</body>');
    const buffer = await shot.screenshot();
    await shot.close();
    await p.getByLabel('Add a screenshot').setInputFiles({ name: 'm.png', mimeType: 'image/png', buffer });
    await p.getByRole('button', { name: 'Cancel' }).waitFor();
  },
  'check screenshot filled in': async (p) => {
    await startCheck(p);
    const shot = await p.context().newPage();
    await shot.setContent('<body style="margin:0;font:28px Arial;padding:24px">Your bank account is locked.</body>');
    const buffer = await shot.screenshot();
    await shot.close();
    await p.getByLabel('Add a screenshot').setInputFiles({ name: 'm.png', mimeType: 'image/png', buffer });
    await p.getByText('Please read this over').waitFor({ timeout: 60_000 });
  },

  'recover danger notice': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Someone is in danger or being threatened' }).check();
  },
  'recover in contact notice': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'They are on the phone or online with the scammer now' }).check();
  },
  'recover question 1': (p) => gotoRoute(p, '/recover'),
  'recover question 2': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Neither' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
  },
  'recover question 2 error': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Neither' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('button', { name: 'Continue' }).click();
  },
  'recover question 3': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Neither' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('checkbox', { name: 'Sent money, or money was taken' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
  },
  'recover question 4': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Neither' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('checkbox', { name: 'Shared a password' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
  },
  'recover question 5': async (p) => {
    await gotoRoute(p, '/recover');
    await p.getByRole('radio', { name: 'Neither' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('checkbox', { name: 'Shared a password' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('radio', { name: 'Earlier today' }).check();
    await p.getByRole('button', { name: 'Continue' }).click();
  },
  'recover plan': reachPlan,
  'recover scripts open': async (p) => {
    await reachPlan(p);
    for (const s of await p.getByText('Show what to say').all()) await s.click();
  },
  'recover report draft': async (p) => {
    await reachPlan(p);
    await p.getByText('Add facts to the report (all optional)').click();
    await p.getByLabel('What happened, in a few sentences').fill('They asked for my card 4111 1111 1111 1111');
  },
  'recover step ticked': async (p) => {
    await reachPlan(p);
    await p.getByRole('checkbox', { name: /^Done: / }).first().check();
  },
  'recover start over confirm': async (p) => {
    await reachPlan(p);
    await p.getByRole('checkbox', { name: /^Done: / }).first().check();
    await p.getByRole('button', { name: 'Start over' }).click();
    await p.getByRole('button', { name: 'No, keep my plan' }).waitFor();
  },

  'staff empty': (p) => gotoRoute(p, '/staff'),
  'staff sample data': samples,
  'staff new form': (p) => gotoRoute(p, '/staff/new'),
  'staff new form error': async (p) => {
    await gotoRoute(p, '/staff/new');
    await p.getByLabel('Date it happened').fill('');
    await p.getByRole('button', { name: 'Save report' }).click();
    await p.getByRole('alert').filter({ hasText: 'Choose the date' }).waitFor();
  },
  'staff detail': async (p) => {
    await samples(p);
    await rowLink(p).click();
    await p.getByRole('heading', { level: 1 }).waitFor();
  },
  'staff delete report dialog': async (p) => {
    await samples(p);
    await rowLink(p).click();
    await p.getByRole('button', { name: 'Delete report' }).click();
    await p.getByRole('dialog').waitFor();
  },
  'staff delete all dialog': async (p) => {
    await samples(p);
    await p.getByRole('button', { name: /Delete all data/ }).click();
    await p.getByRole('dialog').waitFor();
  },
  'staff summary': async (p) => {
    await samples(p);
    await p.getByRole('link', { name: 'Monthly summary' }).click();
    await p.getByRole('heading', { level: 1, name: 'Monthly summary' }).waitFor();
  },
  'staff summary empty': (p) => gotoRoute(p, '/staff/summary'),
};

test.describe('WCAG 2.2 AA on every page and major state', () => {
  for (const [name, setup] of Object.entries(states)) {
    test(name, async ({ page }) => {
      test.setTimeout(90_000);
      await setup(page);
      await expectWcagClean(page, name);
    });
  }
});

/** What a keyboard user sees: press Tab through the page and check each stop is outlined. */
async function focusIsVisible(page: Page): Promise<string[]> {
  const bad: string[] = [];
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen = new Set<string>();
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const label = `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`;
      const mark = el.getAttribute('data-tabmark') ?? String(Math.random());
      el.setAttribute('data-tabmark', mark);
      const draws = (n: Element | null) => {
        if (!n) return false;
        const s = getComputedStyle(n);
        return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none';
      };
      // The app moves focus to a heading after some actions. Tab never stops there, so it needs no ring.
      return { label, mark, ok: el.tabIndex < 0 || draws(el) || draws(el.closest('label')) };
    });
    if (!stop || seen.has(stop.mark)) break;
    seen.add(stop.mark);
    if (!stop.ok) bad.push(stop.label);
  }
  return bad;
}

/** Controls a finger has to hit. Links inside a sentence are exempt: they count as text. */
async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const small: string[] = [];
    const els = [...document.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, summary')];
    for (const el of els) {
      if (el.getClientRects().length === 0) continue;
      if (el.closest('.sr-only') || getComputedStyle(el).opacity === '0' && el.getAttribute('type') !== 'file') continue;
      if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox' || el.type === 'file')) {
        const box = (el.closest('label') ?? el).getBoundingClientRect();
        if (box.height < 48) small.push(`label of ${el.type}`);
        continue;
      }
      if (el instanceof HTMLAnchorElement) {
        const p = el.closest('p, li, figcaption');
        const inSentence = p && (p.textContent ?? '').trim().length > (el.textContent ?? '').trim().length + 12 && getComputedStyle(el).display === 'inline';
        if (inSentence) continue;
      }
      const r = el.getBoundingClientRect();
      if (r.height < 47.5 || r.width < 47.5) small.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return small;
  });
}

const pageStates = ['demo start', 'demo plan', 'demo check result', 'demo staff', 'home', 'check danger question', 'check danger yes', 'check form', 'check high', 'recover question 1', 'recover plan', 'recover report draft', 'staff empty', 'staff sample data', 'staff new form', 'staff summary', 'communities', 'front desk', 'not found'];

test.describe('touch targets, focus and zoom', () => {
  for (const name of pageStates) {
    test(`targets are at least 48px and every control shows focus: ${name}`, async ({ page }) => {
      test.setTimeout(90_000);
      await states[name]!(page);
      expect(await smallTargets(page)).toEqual([]);
      expect(await focusIsVisible(page)).toEqual([]);
    });

    test(`200% text at 640px wide has no sideways scroll or cut-off text: ${name}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: 640, height: 900 });
      await page.addInitScript(() => {
        const set = () => (document.documentElement.style.fontSize = '200%');
        set();
        document.addEventListener('DOMContentLoaded', set);
      });
      await states[name]!(page);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        const w = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > w) out.push(`page scrolls sideways by ${document.documentElement.scrollWidth - w}px`);
        for (const el of document.querySelectorAll<HTMLElement>('main *')) {
          if (el.getClientRects().length === 0) continue;
          const r = el.getBoundingClientRect();
          if (r.right > w + 1 && getComputedStyle(el).position !== 'absolute') out.push(`${el.tagName.toLowerCase()} runs past the edge`);
          const s = getComputedStyle(el);
          if (el.getBoundingClientRect().width <= 1) continue;
          if ((s.overflow === 'hidden' || s.overflowX === 'hidden') && el.scrollWidth > el.clientWidth + 1 && el.children.length === 0 && (el.textContent ?? '').trim()) {
            out.push(`text cut off in ${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 20)}"`);
          }
        }
        return [...new Set(out)].slice(0, 5);
      });
      expect(bad).toEqual([]);
    });
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const route of routes) {
    test(`nothing moves on ${route}`, async ({ page }) => {
      await gotoRoute(page, route);
      const moving = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('*')]
          .filter((el) => {
            const s = getComputedStyle(el);
            const dur = (v: string) => v.split(',').some((x) => parseFloat(x) > 0.001);
            return dur(s.transitionDuration) || dur(s.animationDuration);
          })
          .map((el) => el.tagName.toLowerCase())
          .slice(0, 5),
      );
      expect(moving).toEqual([]);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).not.toBe('smooth');
    });
  }
});
