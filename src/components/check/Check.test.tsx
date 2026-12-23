import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rulesDetector } from '@/lib/detector';
import type { CheckResult } from '@/lib/detector';
import { App } from '@/App';

async function setup() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/check']}>
      <App />
    </MemoryRouter>,
  );
  // Today's form comes after the first question.
  fireEvent.click(await screen.findByRole('button', { name: 'No, go to the check' }));
  return user;
}

function setupAsking() {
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
    await setup();
    await screen.findByRole('heading', { level: 1, name: 'Check something suspicious' });
    expect(screen.getByRole('radio', { name: 'A message or email' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'A phone call or visit' })).not.toBeChecked();
    expect(screen.getByLabelText('Paste the message here')).toBeInTheDocument();
    expect(screen.getByText(/not sent anywhere and not saved/)).toBeInTheDocument();
  });

  it('changes the label and button for a call', async () => {
    const user = await setup();
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('radio', { name: 'A phone call or visit' }));
    expect(screen.getByLabelText('Describe what the caller said and asked for')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check this call' })).toBeInTheDocument();
  });

  it('shows an inline error and focuses the field when it is empty', async () => {
    const user = await setup();
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    const field = screen.getByRole('textbox');
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(/Paste the message you want to check/);
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('treats spaces only as empty', async () => {
    const user = await setup();
    await screen.findByRole('heading', { level: 1 });
    await user.type(screen.getByRole('textbox'), '   ');
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(/Paste the message you want to check/);
  });
});

describe('check result', () => {
  it('shows a high risk result in order, with focus on the heading', async () => {
    const user = await setup();
    await check(user, SCAM);
    const heading = await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(heading).toHaveFocus();
    expect(
      screen.getByText('If you already shared something or paid, choose “I already clicked, replied or paid” below.'),
    ).toBeInTheDocument();
    const text = document.body.textContent ?? '';
    const order = [
      'High risk',
      'Why we say this',
      'How to check for yourself',
      'Links in the message',
      'This tool looks for known warning signs. It can miss things.',
      'I already clicked, replied or paid',
      'Check something else',
    ].map((s) => (s === 'I already clicked, replied or paid' ? text.lastIndexOf(s) : text.indexOf(s)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(screen.getAllByRole('heading', { level: 4 }).length).toBeLessThanOrEqual(4);
    expect(document.querySelectorAll('blockquote q').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'I already clicked, replied or paid' })).toHaveAttribute('href', '/recover');
  });

  it('shows links from the message as plain text, never as links', async () => {
    const user = await setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(screen.getByText('http://amaz0n-help.example.com/verify')).toBeInTheDocument();
    for (const a of document.querySelectorAll('main a')) {
      const href = a.getAttribute('href') ?? '';
      expect(href).not.toMatch(/amaz0n|^https?:/);
      // The only phone link is the 911 one.
      if (href.startsWith('tel:')) expect(href).toBe('tel:911');
    }
  });

  it('says "No warning signs found" for a delivered one-time code, never safe or green', async () => {
    const user = await setup();
    await check(user, CODE);
    const heading = await screen.findByRole('heading', { level: 2, name: 'No warning signs found' });
    expect(heading.parentElement?.className).not.toMatch(/green|done/);
    expect(document.body.textContent).not.toMatch(/\b(safe|legitimate|verified)\b/i);
    expect(screen.getByText('This tool looks for known warning signs. It can miss things.')).toBeInTheDocument();
  });

  it('quotes the exact words typed, even when they hold a code', async () => {
    const user = await setup();
    const typed = 'Please read me the code 482913 we sent. Do not tell your bank. Buy gift cards today.';
    await check(user, typed);
    await screen.findByRole('heading', { level: 2 });
    const quotes = [...document.querySelectorAll('blockquote q')].map((q) => q.textContent ?? '');
    expect(quotes.length).toBeGreaterThan(0);
    for (const q of quotes) expect(typed).toContain(q);
    expect(document.body.textContent).not.toContain('[code hidden]');
  });

  it('shows the one link beside a reason that only quotes a company name', async () => {
    const user = await setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    expect(screen.getByText(/The link: http:\/\/amaz0n-help\.example\.com\/verify/)).toBeInTheDocument();
  });

  it('says "We could not judge this" for non-English text', async () => {
    const user = await setup();
    await check(user, 'Hola, necesito que me envíes dinero por favor hoy mismo gracias amigo');
    await screen.findByRole('heading', { level: 2, name: 'We could not judge this' });
    expect(screen.getByText(/only read English/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'How to check for yourself' })).toBeInTheDocument();
  });

  it('keeps the text for editing, and clears it for something else', async () => {
    const user = await setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    await user.click(screen.getByRole('button', { name: 'Change what I wrote' }));
    expect(screen.getByRole('textbox')).toHaveValue(SCAM);
    expect(screen.getByRole('textbox')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await user.click(await screen.findByRole('button', { name: 'Check something else' }));
    // The danger question is asked again before the empty form.
    expect(screen.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'No, go to the check' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});

const NONE_FOUND: CheckResult = {
  status: 'judged',
  level: 'none_found',
  reasons: [],
  nextStep: 'Do not use any link or number in the message. Use a number you already have.',
  verify: ['Call the number on the back of your card.'],
  links: [],
  limits: [],
};

describe('the 911 line', () => {
  afterEach(() => vi.restoreAllMocks());

  async function resultFor(result: CheckResult) {
    vi.spyOn(rulesDetector, 'check').mockResolvedValue(result);
    const user = await setup();
    await check(user, 'He said he will come to my door and hurt me if I do not answer.');
    return screen.findByRole('heading', { level: 2 });
  }

  it.each([
    ['none found', NONE_FOUND],
    [
      'could not judge',
      { status: 'cannot_judge', limit: 'too_short', message: 'This is too short to judge.', verify: ['Ask someone you trust.'], reasons: [], links: [] } satisfies CheckResult,
    ],
  ])('shows it under the heading and before the next step when the result is %s', async (_n, result) => {
    const heading = await resultFor(result);
    const line = screen.getByText(/If someone is threatening or hurting you, will not leave, or might hurt themselves,/);
    const next = screen.getByText(result.status === 'judged' ? result.nextStep : result.message);
    expect(heading.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const link = screen.getByRole('link', { name: 'call 911' });
    expect(link).toHaveAttribute('href', 'tel:911');
    expect(link.className).toMatch(/min-h-12/);
    expect(line.closest('div')?.className ?? '').not.toMatch(/urgent-tint/);
  });

  it('adds the limit line under it only when nothing was found or it could not judge', async () => {
    await resultFor(NONE_FOUND);
    expect(screen.getByText('This tool looks for signs of a scam. It cannot tell whether someone is in danger.')).toBeInTheDocument();
  });

  it('is not said twice when the next step already names 911', async () => {
    await resultFor({ ...NONE_FOUND, nextStep: 'If you feel in danger, call 911. Stop replying.' });
    expect(screen.queryByText(/If someone is threatening or hurting you/)).not.toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /911/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'tel:911');
  });
});

describe('when checking fails', () => {
  afterEach(() => vi.restoreAllMocks());

  it('says so in plain words and keeps the text', async () => {
    vi.spyOn(rulesDetector, 'check').mockRejectedValue(new Error('boom'));
    const user = await setup();
    await check(user, SCAM);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong and we could not check this. Try again, or ask someone you trust.',
    );
    expect(screen.getByRole('textbox')).toHaveValue(SCAM);
    expect(screen.getByRole('button', { name: 'Check this message' })).toBeEnabled();
  });

  it('shows the same 911 line as a result', async () => {
    vi.spyOn(rulesDetector, 'check').mockRejectedValue(new Error('boom'));
    const user = await setup();
    await check(user, SCAM);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('If someone is threatening or hurting you, will not leave, or might hurt themselves, call 911.');
    expect(alert.querySelector('a[href="tel:911"]')).not.toBeNull();
  });
});

describe('links', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lists a link written twice once', async () => {
    const link = { raw: 'http://amaz0n-help.example.com/verify', notes: ['The name is spelled with a zero.'] } as CheckResult['links'][number];
    vi.spyOn(rulesDetector, 'check').mockResolvedValue({ ...NONE_FOUND, links: [link, { ...link }] });
    const user = await setup();
    await check(user, SCAM);
    await screen.findByRole('heading', { level: 2 });
    expect(screen.getAllByText(link.raw)).toHaveLength(1);
  });

  it('says "What we noticed" when it could not judge but has reasons', async () => {
    const reason = { group: 'secrecy', title: 'Asks you to keep it secret', explanation: 'x', quote: 'tell no one', start: 0, end: 5 } as never;
    vi.spyOn(rulesDetector, 'check').mockResolvedValue({
      status: 'cannot_judge', limit: 'not_english', message: 'We can only read English.', verify: ['Ask someone you trust.'], reasons: [reason], links: [],
    });
    const user = await setup();
    await check(user, SCAM);
    expect(await screen.findByRole('heading', { level: 3, name: 'What we noticed' })).toBeInTheDocument();
    expect(screen.queryByText('Why we say this')).not.toBeInTheDocument();
  });
});

describe('the danger question', () => {
  afterEach(() => vi.restoreAllMocks());

  it('comes first, with three equal answers and the same page heading', async () => {
    setupAsking();
    expect(await screen.findByRole('heading', { level: 1, name: 'Check something suspicious' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toBeInTheDocument();
    expect(screen.getByText(/threats, a stranger who will not leave/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^(Yes|I am not sure|No, go to the check)$/ })).toHaveLength(3);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('No shows the form and puts focus on the first choice', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'No, go to the check' }));
    expect(screen.getByRole('radio', { name: 'A message or email' })).toHaveFocus();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('Yes shows the 911 panel with focus on its headline', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'Yes' }));
    const head = screen.getByRole('heading', { level: 2, name: 'Call 911 now.' });
    expect(head).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911');
    expect(screen.getByText('Come back to this page when everyone is safe.')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Something already happened' }).every((a) => a.getAttribute('href') === '/recover')).toBe(true);
    expect(screen.getAllByRole('link', { name: 'Something already happened' })).toHaveLength(1);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('I am not sure shows the same panel with its own headline', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'I am not sure' }));
    expect(screen.getByRole('heading', { level: 2, name: 'If you think someone could be hurt, call 911.' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911');
  });

  it('Back returns to the question, with focus on its heading', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toHaveFocus();
  });

  it('after Yes, continuing gives the form, and the result leads with the strong line instead of the usual one', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'Continue to the check' }));
    expect(screen.getByRole('radio', { name: 'A message or email' })).toHaveFocus();
    await user.click(screen.getByRole('textbox'));
    await user.paste(SCAM);
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await screen.findByRole('heading', { level: 2, name: 'High risk' });
    const notice = screen.getByTestId('danger-notice');
    expect(notice).toHaveTextContent('You said someone is in danger. Call 911 first.');
    expect(notice.querySelector('a[href="tel:911"]')).not.toBeNull();
    expect(screen.queryByText(/If someone is threatening or hurting you/)).not.toBeInTheDocument();
  });

  it('after I am not sure, the result and the failure message say so', async () => {
    const spy = vi.spyOn(rulesDetector, 'check').mockRejectedValueOnce(new Error('boom'));
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'I am not sure' }));
    await user.click(screen.getByRole('button', { name: 'Continue to the check' }));
    await user.click(screen.getByRole('textbox'));
    await user.paste(CODE);
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You were not sure if someone is in danger. If you think someone could be hurt, call 911.',
    );
    spy.mockRestore();
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await screen.findByRole('heading', { level: 2, name: 'No warning signs found' });
    expect(screen.getByTestId('danger-notice')).toHaveTextContent('You were not sure if someone is in danger.');
  });

  it('after No, the result is exactly as before', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'No, go to the check' }));
    await user.click(screen.getByRole('textbox'));
    await user.paste(CODE);
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await screen.findByRole('heading', { level: 2, name: 'No warning signs found' });
    expect(screen.queryByTestId('danger-notice')).not.toBeInTheDocument();
    expect(screen.getByText(/If someone is threatening or hurting you/)).toBeInTheDocument();
    expect(screen.getByTestId('danger-limit')).toHaveTextContent('It cannot tell whether someone is in danger.');
  });

  it('Change what I wrote keeps the text and does not ask again; Check something else clears and asks again', async () => {
    const user = setupAsking();
    await user.click(await screen.findByRole('button', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'Continue to the check' }));
    await user.click(screen.getByRole('textbox'));
    await user.paste(CODE);
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await screen.findByTestId('danger-notice');
    await user.click(screen.getByRole('button', { name: 'Change what I wrote' }));
    expect(screen.getByRole('textbox')).toHaveValue(CODE);
    expect(screen.queryByRole('heading', { name: 'Is anyone in danger right now?' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Check this message' }));
    await screen.findByTestId('danger-notice');
    await user.click(screen.getByRole('button', { name: 'Check something else' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Is anyone in danger right now?' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'No, go to the check' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});
