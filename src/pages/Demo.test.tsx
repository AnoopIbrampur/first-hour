import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/App';

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('the tour', () => {
  it('opens on a start page whose heading does not say Example', async () => {
    renderAt('/demo');
    expect(await screen.findByRole('heading', { level: 1, name: 'See how it works' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start the tour' })).toHaveAttribute('href', '/demo/plan');
  });

  it('shows the example plan, says Example in the heading, and saves nothing', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem('first-hour:recovery', 'REAL PLAN');
    renderAt('/demo/plan');
    expect(await screen.findByRole('heading', { level: 1, name: /What to do now/ })).toHaveTextContent('Example: What to do now');
    await user.click(screen.getAllByRole('checkbox', { name: /^Done: / })[0]!);
    expect(window.sessionStorage.getItem('first-hour:recovery')).toBe('REAL PLAN');
    expect(window.sessionStorage.length).toBe(1);
    expect(window.localStorage.length).toBe(0);
  });

  it('shows the not-found page for another address', async () => {
    renderAt('/demo/nope');
    expect(await screen.findByRole('heading', { level: 1, name: /could not find/i })).toBeInTheDocument();
  });

  it('keeps the staff list in memory and never shows real records', async () => {
    window.localStorage.setItem('first-hour:staff-incidents', 'REAL RECORDS');
    renderAt('/demo/staff');
    expect(await screen.findByRole('heading', { level: 1, name: /Incident list/ })).toHaveTextContent('Example: Incident list');
    expect(screen.queryByRole('button', { name: /Delete all data/ })).toBeNull();
    expect(screen.queryByText(/not saving/)).toBeNull();
    expect(window.localStorage.getItem('first-hour:staff-incidents')).toBe('REAL RECORDS');
  });
});
