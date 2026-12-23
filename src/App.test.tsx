import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { config } from './config';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('Home', () => {
  it('shows both choices with the right links', () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: /check something suspicious/i })).toHaveAttribute('href', '/check');
    const recover = screen.getAllByRole('link', { name: /something already happened/i });
    expect(recover.length).toBeGreaterThan(0);
    for (const link of recover) expect(link).toHaveAttribute('href', '/recover');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});

describe('Layout', () => {
  it.each(['/', '/check', '/recover', '/staff', '/communities', '/nope'])(
    'has the recovery link in the header on %s',
    async (path) => {
      renderAt(path);
      await screen.findByRole('heading', { level: 1 });
      const header = screen.getByRole('banner');
      const link = header.querySelector('a[href="/recover"]');
      expect(link).not.toBeNull();
      expect(link).toHaveTextContent('Something already happened');
    },
  );

  it('shows the notices in the footer', () => {
    renderAt('/');
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(config.demoNotice);
    expect(footer).toHaveTextContent(config.privacyNotice);
  });

  it('shows not-found for an unknown route', async () => {
    renderAt('/nope');
    expect(await screen.findByRole('heading', { level: 1, name: /could not find/i })).toBeInTheDocument();
  });

  it('moves focus to the h1 and sets the title on navigation, not on first load', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
    await user.click(screen.getByRole('link', { name: /check something suspicious/i }));
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Check something suspicious' });
    await waitFor(() => expect(h1).toHaveFocus());
    expect(document.title).toBe(`Check something suspicious | ${config.appName}`);
  });

  it('skip button moves focus to main', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: /skip to content/i }));
    expect(screen.getByRole('main')).toHaveFocus();
  });
});
