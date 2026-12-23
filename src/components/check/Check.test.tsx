import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';

function setup() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/check']}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

const SCAM =
  'Your Amazon account is locked. Buy gift cards and read me the numbers today. Do not tell your bank. http://amaz0n-help.example.com/verify';
const CODE = 'Your one-time code is 482913. It expires in 10 minutes. Do not share it with anyone.';

async function check(user: ReturnType<typeof userEvent.setup>, text: string) {
  await screen.findByRole('heading', { level: 1, name: 'Check something suspicious' });
  await user.click(screen.getByRole('textbox'));
  await user.paste(text);
  await user.click(screen.getByRole('button', { name: 'Check this message' }));
}

describe('check form', () => {
  it('has a labelled field, a choice of two kinds and the privacy sentence', async () => {
    setup();
    await screen.findByRole('heading', { level: 1, name: 'Check something suspicious' });
    expect(screen.getByRole('radio', { name: 'A message or email' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'A phone call or visit' })).not.toBeChecked();
    expect(screen.getByLabelText('Paste the message here')).toBeInTheDocument();
    expect(screen.getByText(/not sent anywhere and not saved/)).toBeInTheDocument();
  });

  it('changes the label and button for a call', async () => {
    const user = setup();
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('radio', { name: 'A phone call or visit' }));
    expect(screen.getByLabelText('Describe what the caller said and asked for')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check this call' })).toBeInTheDocument();
  });

  it('shows an inline error and focuses the field when it is empty', async () => {
    const user = setup();
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    const field = screen.getByRole('textbox');
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(/Paste the message you want to check/);
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('treats spaces only as empty', async () => {
    const user = setup();
    await screen.findByRole('heading', { level: 1 });
    await user.type(screen.getByRole('textbox'), '   ');
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(/Paste the message you want to check/);
  });
});

describe('check result', () => {
  it('shows a high risk result in order, with focus on the heading', async () => {
    const user = setup();
    await check(user, SCAM);
    const heading = await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(heading).toHaveFocus();
    const text = document.body.textContent ?? '';
    const order = [
      'High risk',
      'Why we say this',
      'How to check for yourself',
      'Links in the message',
      'This tool looks for known warning signs. It can miss things.',
      'I already clicked, replied or paid',
      'Check something else',
    ].map((s) => text.indexOf(s));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(screen.getAllByRole('heading', { level: 4 }).length).toBeLessThanOrEqual(4);
    expect(document.querySelectorAll('blockquote q').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'I already clicked, replied or paid' })).toHaveAttribute('href', '/recover');
  });

  it('shows links from the message as plain text, never as links', async () => {
    const user = setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(screen.getByText('http://amaz0n-help.example.com/verify')).toBeInTheDocument();
    for (const a of document.querySelectorAll('main a')) {
      expect(a.getAttribute('href') ?? '').not.toMatch(/amaz0n|^https?:|^tel:/);
    }
  });

  it('says "No warning signs found" for a delivered one-time code, never safe or green', async () => {
    const user = setup();
    await check(user, CODE);
    const heading = await screen.findByRole('heading', { level: 2, name: 'No warning signs found' });
    expect(heading.parentElement?.className).not.toMatch(/green|done/);
    expect(document.body.textContent).not.toMatch(/\b(safe|legitimate|verified)\b/i);
    expect(screen.getByText('This tool looks for known warning signs. It can miss things.')).toBeInTheDocument();
  });

  it('quotes the exact words typed, even when they hold a code', async () => {
    const user = setup();
    const typed = 'Please read me the code 482913 we sent. Do not tell your bank. Buy gift cards today.';
    await check(user, typed);
    await screen.findByRole('heading', { level: 2 });
    const quotes = [...document.querySelectorAll('blockquote q')].map((q) => q.textContent ?? '');
    expect(quotes.length).toBeGreaterThan(0);
    for (const q of quotes) expect(typed).toContain(q);
    expect(document.body.textContent).not.toContain('[code hidden]');
  });

  it('shows the one link beside a reason that only quotes a company name', async () => {
    const user = setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(screen.getByText(/The link: http:\/\/amaz0n-help\.example\.com\/verify/)).toBeInTheDocument();
  });

  it('says "We could not judge this" for non-English text', async () => {
    const user = setup();
    await check(user, 'Hola, necesito que me envíes dinero por favor hoy mismo gracias amigo');
    await screen.findByRole('heading', { level: 2, name: 'We could not judge this' });
    expect(screen.getByText(/only read English/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'How to check for yourself' })).toBeInTheDocument();
  });

  it('keeps the text for editing, and clears it for something else', async () => {
    const user = setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    await user.click(screen.getByRole('button', { name: 'Change what I wrote' }));
    expect(screen.getByRole('textbox')).toHaveValue(SCAM);
    expect(screen.getByRole('textbox')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await user.click(await screen.findByRole('button', { name: 'Check something else' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('textbox')).toHaveFocus();
  });
});
