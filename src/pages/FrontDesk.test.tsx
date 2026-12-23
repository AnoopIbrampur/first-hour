import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FRONT_DESK } from '@/content/frontDesk';
import { RECOVERY_STEPS } from '@/content/recovery';
import FrontDesk from './FrontDesk';

function renderPage() {
  return render(
    <MemoryRouter>
      <FrontDesk />
    </MemoryRouter>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe('FrontDesk', () => {
  it('shows the title, the sheet heading and the intro', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: FRONT_DESK.title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: FRONT_DESK.sheetTitle })).toBeInTheDocument();
    expect(screen.getByText(FRONT_DESK.sheetIntro)).toBeInTheDocument();
  });

  it('lists the steps in order, numbered 1 to 10 across the groups', () => {
    renderPage();
    const sheet = screen.getByTestId('desk-sheet');
    const lists = within(sheet).getAllByRole('list').filter((l) => l.tagName === 'OL');
    const items = lists.flatMap((l) => within(l).getAllByRole('listitem', { hidden: false }).filter((li) => li.parentElement === l));
    expect(items).toHaveLength(FRONT_DESK.steps.length);
    expect(FRONT_DESK.steps).toHaveLength(10);
    items.forEach((li, i) => {
      const own = FRONT_DESK.steps[i]!.action + FRONT_DESK.steps[i]!.detail;
      // The report contacts sit inside the last step.
      if (i < items.length - 1) expect(li.textContent).toBe(own);
      else expect(li.textContent!.startsWith(own)).toBe(true);
    });
    expect(items[items.length - 1]!.querySelector('.desk-reports')).not.toBeNull();
    let expected = 1;
    for (const ol of lists) {
      expect(ol).toHaveAttribute('start', String(expected));
      expected += [...ol.children].length;
    }
    expect(expected).toBe(11);
    expect(items[0]).toHaveTextContent('call 911 first');
  });

  it('prints with one click on the print button', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: FRONT_DESK.printButton }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('shows the QR code once, with a label, and the typed address as plain text', () => {
    renderPage();
    const codes = screen.getAllByRole('img', { name: FRONT_DESK.plan.codeLabel });
    expect(codes).toHaveLength(1);
    expect(codes[0]!.tagName.toLowerCase()).toBe('svg');
    expect(codes[0]!.querySelectorAll('path')).toHaveLength(1);
    expect(document.querySelector('.desk-address')!.textContent).toBe('anoopibrampur.github.io/first-hour');
  });

  it('offers a normal link to the plan on screen', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Open the plan here' })).toHaveAttribute('href', '/recover');
  });

  it('shows only phone numbers that exist in the recovery steps, and no forbidden words', () => {
    renderPage();
    const text = document.body.textContent ?? '';
    const known = new Set(RECOVERY_STEPS.flatMap((s) => s.contacts ?? []).flatMap((c) => (c.phone ? [c.phone] : [])));
    const shown = text.match(/(?<!\d)\d-\d{3}-\d{3}-\d{4}(?!\d)|(?<!\d)911(?!\d)/g) ?? [];
    expect(shown.length).toBeGreaterThan(3);
    for (const n of shown) expect(known.has(n), n).toBe(true);
    expect(text).not.toMatch(/safe to|legitimate|verified|guarantee|fell for/i);
    expect(text).not.toMatch(/\bAI\b/);
    expect(text).toContain('Steps come from: FBI IC3, FTC, SSA. Last checked December 22, 2026.');
  });

  it('lets the typed address break only after the slash', () => {
    renderPage();
    const address = document.querySelector('.desk-address')!;
    expect(address.textContent).toBe('anoopibrampur.github.io/first-hour');
    expect(address.querySelector('wbr')).not.toBeNull();
    expect(address.querySelector('.desk-nowrap')!.textContent).toBe('first-hour');
  });

  it('has one copy of the sheet', () => {
    renderPage();
    expect(screen.getAllByText(FRONT_DESK.sheetTitle)).toHaveLength(1);
    expect(screen.getAllByText(FRONT_DESK.limits)).toHaveLength(1);
  });
});
