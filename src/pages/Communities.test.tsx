import { formatChecked } from '@/components/recovery/format';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { config } from '@/config';
import { COMMUNITIES } from '@/content/communities';
import Communities from './Communities';

function renderPage() {
  return render(
    <MemoryRouter>
      <Communities />
    </MemoryRouter>,
  );
}

describe('Communities', () => {
  it('renders the title and every section heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: COMMUNITIES.title })).toBeInTheDocument();
    for (const h of [COMMUNITIES.problem, COMMUNITIES.how, COMMUNITIES.does, COMMUNITIES.doesNot, COMMUNITIES.contact]) {
      expect(screen.getByRole('heading', { level: 2, name: h.heading })).toBeInTheDocument();
    }
  });

  it('shows every list item as written', () => {
    renderPage();
    for (const item of [...COMMUNITIES.how.items, ...COMMUNITIES.does.items, ...COMMUNITIES.doesNot.items]) {
      expect(screen.getByText(item)).toBeInTheDocument();
    }
  });

  it('puts the source link and checked date next to the statistic', () => {
    renderPage();
    const { stat } = COMMUNITIES.problem;
    expect(screen.getByText(stat.text)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: new RegExp(stat.sourceTitle) });
    expect(link).toHaveAttribute('href', stat.sourceUrl);
    expect(link.closest('figure')).toHaveTextContent(`Checked ${formatChecked(stat.checkedOn)}`);
  });

  it('has a mailto button with the pilot subject', () => {
    renderPage();
    const button = screen.getByRole('link', { name: COMMUNITIES.contact.button });
    const href = button.getAttribute('href') ?? '';
    expect(href.startsWith(`mailto:${config.contactEmail}?`)).toBe(true);
    expect(new URLSearchParams(href.split('?')[1]).get('subject')).toBe(`${config.appName} pilot`);
  });
});
