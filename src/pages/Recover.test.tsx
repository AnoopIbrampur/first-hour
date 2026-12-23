import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/App';

afterEach(() => window.sessionStorage.clear());

function renderRecover(path = '/recover') {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

const heading = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });
const cont = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Continue' }));

describe('recovery questions', () => {
  it('starts with question 1 of 5 and a Back button', async () => {
    renderRecover();
    await heading(/Is anyone in danger/);
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Is anyone in danger/ })).toBeInTheDocument();
  });

  it('shows an error tied to the group, moves focus to it, and keeps Continue enabled', async () => {
    const user = renderRecover();
    await heading(/Is anyone in danger/);
    await cont(user);
    const error = screen.getByText('Choose one answer to go on.');
    expect(error).toHaveFocus();
    expect(screen.getByRole('group')).toHaveAttribute('aria-describedby', error.id);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });

  it('shows Call 911 at once for danger, and Hang up for contact', async () => {
    const user = renderRecover();
    await heading(/Is anyone in danger/);
    await user.click(screen.getByRole('radio', { name: 'Someone is in danger or being threatened' }));
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Call 911 now.');
    expect(within(alert).getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911');
    expect(alert).toHaveTextContent('Come back to this page when everyone is safe.');
    await user.click(screen.getByRole('radio', { name: 'They are on the phone or online with the scammer now' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Hang up now. You do not have to explain.');
    await user.click(screen.getByRole('radio', { name: 'Neither' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('"None of these" clears the others, and choosing another clears it', async () => {
    const user = renderRecover();
    await heading(/Is anyone in danger/);
    await user.click(screen.getByRole('radio', { name: 'Neither' }));
    await cont(user);
    await heading('What happened?');
    await user.click(screen.getByRole('checkbox', { name: 'Clicked a link' }));
    await user.click(screen.getByRole('checkbox', { name: 'Shared a password' }));
    await user.click(screen.getByRole('checkbox', { name: 'None of these, or not sure' }));
    expect(screen.getByRole('checkbox', { name: 'Clicked a link' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Shared a password' })).not.toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Clicked a link' }));
    expect(screen.getByRole('checkbox', { name: 'None of these, or not sure' })).not.toBeChecked();
  });

  it('asks about payment only after "Sent money", and counts 4 questions otherwise', async () => {
    const user = renderRecover();
    await heading(/Is anyone in danger/);
    await user.click(screen.getByRole('radio', { name: 'Neither' }));
    await cont(user);
    await user.click(screen.getByRole('checkbox', { name: 'Clicked a link' }));
    await cont(user);
    await heading('When did it happen?');
    expect(screen.getByText('Question 3 of 4')).toBeInTheDocument();
  });

  it('goes to question 1 from a link to a later question', async () => {
    renderRecover('/recover?step=helper');
    await heading(/Is anyone in danger/);
  });
});

describe('recovery plan', () => {
  async function toPlan(user: ReturnType<typeof userEvent.setup>) {
    await heading(/Is anyone in danger/);
    await user.click(screen.getByRole('radio', { name: 'Neither' }));
    await cont(user);
    await user.click(screen.getByRole('checkbox', { name: 'Sent money' }));
    await cont(user);
    await user.click(screen.getByRole('checkbox', { name: 'Gift card' }));
    await cont(user);
    await user.click(screen.getByRole('radio', { name: 'Within the last hour' }));
    await cont(user);
    await user.click(screen.getByRole('radio', { name: 'The person it happened to' }));
    await cont(user);
    await heading('What to do now');
  }

  it('builds the plan, ticks steps, and keeps the ticks in session storage', async () => {
    const user = renderRecover();
    await toPlan(user);
    expect(screen.getByText(/^0 of \d+ steps done$/)).toBeInTheDocument();
    expect(screen.queryByText(/Read each step aloud together/)).toBeNull();
    expect(screen.getByText('Start at the top. Do one step at a time.')).toBeInTheDocument();
    const box = screen.getByRole('checkbox', { name: /^Done: Stop all contact/ });
    await user.click(box);
    expect(screen.getByText(/^1 of \d+ steps done$/)).toBeInTheDocument();
    expect(window.sessionStorage.getItem('first-hour:recovery')).toContain('stop-contact');
  });

  it('shows source lines with a checked date and phone links', async () => {
    const user = renderRecover();
    await toPlan(user);
    expect(screen.getAllByText(/Checked December 22, 2026/).length).toBeGreaterThan(5);
    expect(screen.getByRole('link', { name: /Call Amazon: 1-888-280-4331/ })).toHaveAttribute('href', 'tel:+18882804331');
  });

  it('reveals a script and its blanks', async () => {
    const user = renderRecover();
    await toPlan(user);
    await user.click(screen.getAllByText('Show what to say')[0] as HTMLElement);
    expect(screen.getAllByText('Before you hang up, ask:')[0]).toBeVisible();
    expect(screen.getAllByText('blank').length).toBeGreaterThan(0);
  });

  it('masks a card number in the report draft and says so', async () => {
    const user = renderRecover();
    await toPlan(user);
    await user.click(screen.getByText('Add facts to the report (all optional)'));
    await user.type(screen.getByLabelText('What happened, in a few sentences'), 'card 4111 1111 1111 1111');
    expect(screen.getByLabelText('Report draft preview')).toHaveTextContent('[card number hidden]');
    expect(screen.getByLabelText('Report draft preview')).not.toHaveTextContent('4111');
    expect(screen.getByText(/We hid what looks like a card number/)).toBeInTheDocument();
  });

  it('start over asks first when something is ticked', async () => {
    const user = renderRecover();
    await toPlan(user);
    await user.click(screen.getByRole('checkbox', { name: /^Done: Stop all contact/ }));
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByText(/Start over\?/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes, start over' }));
    await heading(/Is anyone in danger/);
    expect(window.sessionStorage.getItem('first-hour:recovery')).toBeNull();
  });
});
