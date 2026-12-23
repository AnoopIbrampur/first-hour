import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';

const read = vi.hoisted(() => vi.fn());

vi.mock('@/lib/ocr', async () => {
  const errors = await vi.importActual<typeof import('@/lib/ocr/errors')>('@/lib/ocr/errors');
  return { ...errors, readScreenshot: read };
});

const revoke = vi.fn();

beforeEach(() => {
  read.mockReset();
  revoke.mockReset();
  URL.createObjectURL = vi.fn(() => 'blob:fake-1');
  URL.revokeObjectURL = revoke;
});
afterEach(() => vi.restoreAllMocks());

function setup() {
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter initialEntries={['/check']}>
      <App />
    </MemoryRouter>,
  );
  return { user, view };
}

const png = () => new File(['x'], 'shot.png', { type: 'image/png' });
const choose = (user: ReturnType<typeof userEvent.setup>) =>
  user.upload(screen.getByLabelText('Add a screenshot'), png());

describe('screenshot input', () => {
  it('puts the words in the box with a notice, shows a preview, and does not check by itself', async () => {
    read.mockResolvedValue({ text: 'Your account is locked' });
    const { user } = setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('Your account is locked'));
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(screen.getByText('Please read this over. Fix anything that looks wrong, then check it.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The screenshot you added' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('shows progress in words with Cancel, and cancelling returns to the start', async () => {
    read.mockImplementation(
      (_f: Blob, o: { signal: AbortSignal; onProgress: (p: unknown) => void }) =>
        new Promise((_res, rej) => {
          o.onProgress({ stage: 'reading', fraction: 0.4 });
          o.signal.addEventListener('abort', () => rej(Object.assign(new Error('x'), { name: 'OcrError', code: 'cancelled' })));
        }),
    );
    const { user } = setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    expect(await screen.findByRole('status')).toHaveTextContent('Reading the picture…');
    expect(screen.getByRole('button', { name: 'Check this message' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(revoke).toHaveBeenCalledWith('blob:fake-1');
  });

  it('shows the error and a next step, and no preview', async () => {
    const { OcrError } = await import('@/lib/ocr/errors');
    read.mockRejectedValue(new OcrError('no_text'));
    const { user } = setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find any words/);
    expect(screen.queryByRole('img', { name: 'The screenshot you added' })).not.toBeInTheDocument();
  });

  it('reads a picture pasted into the box, and still pastes plain text', async () => {
    read.mockResolvedValue({ text: 'From the picture' });
    const { user } = setup();
    await screen.findByRole('heading', { level: 1 });
    const box = screen.getByRole('textbox');
    await user.click(box);
    await user.paste('plain words');
    expect(box).toHaveValue('plain words');
    expect(read).not.toHaveBeenCalled();
    await act(async () => {
      const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
      ev.clipboardData = { files: [png()], getData: () => '' };
      box.dispatchEvent(ev);
    });
    await waitFor(() => expect(box).toHaveValue('plain words\n\nFrom the picture'));
  });

  it('stops reading and frees the preview when the person leaves the page', async () => {
    let aborted = false;
    read.mockImplementation(
      (_f: Blob, o: { signal: AbortSignal }) =>
        new Promise(() => o.signal.addEventListener('abort', () => (aborted = true))),
    );
    const { user, view } = setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await screen.findByRole('status');
    view.unmount();
    expect(aborted).toBe(true);
    expect(revoke).toHaveBeenCalledWith('blob:fake-1');
  });
});
