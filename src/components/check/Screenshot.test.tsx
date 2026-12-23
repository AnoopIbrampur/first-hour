import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

async function setup() {
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter initialEntries={['/check']}>
      <App />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'No, go to the check' }));
  return { user, view };
}

const png = () => new File(['x'], 'shot.png', { type: 'image/png' });
const choose = (user: ReturnType<typeof userEvent.setup>) =>
  user.upload(screen.getByLabelText('Add a screenshot'), png());

describe('screenshot input', () => {
  it('puts the words in the box with a notice, shows a preview, and does not check by itself', async () => {
    read.mockResolvedValue({ text: 'Your account is locked' });
    const { user } = await setup();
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
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Reading the picture…'));
    expect(screen.getByRole('button', { name: 'Check this message' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(revoke).toHaveBeenCalledWith('blob:fake-1');
  });

  it('shows the error and a next step, and no preview', async () => {
    const { OcrError } = await import('@/lib/ocr/errors');
    read.mockRejectedValue(new OcrError('no_text'));
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find any words/);
    expect(screen.queryByRole('img', { name: 'The screenshot you added' })).not.toBeInTheDocument();
  });

  it('reads a picture pasted into the box, and still pastes plain text', async () => {
    read.mockResolvedValue({ text: 'From the picture' });
    const { user } = await setup();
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
    expect(screen.getByRole('status')).toHaveTextContent('The words from the picture were added below what you had.');
  });

  it('uses a pasted picture only when there are no words on the clipboard', async () => {
    read.mockResolvedValue({ text: 'From the picture' });
    await setup();
    await screen.findByRole('heading', { level: 1 });
    const box = screen.getByRole('textbox');
    const paste = (text: string) =>
      act(async () => {
        const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
        ev.clipboardData = { files: [png()], getData: (t: string) => (t === 'text/plain' ? text : '') };
        box.dispatchEvent(ev);
      });
    await paste('Copied from a document');
    expect(read).not.toHaveBeenCalled();
    await paste('');
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  });

  it('cancel goes back at once, clears the preview, and ignores a late result', async () => {
    let finish: (v: { text: string }) => void = () => undefined;
    read.mockImplementation(() => new Promise((res) => (finish = res)));
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    // The reader ignores the abort and finishes anyway.
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'The screenshot you added' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Add a screenshot')).toHaveFocus();
    await act(async () => finish({ text: 'Late words' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('a second picture replaces the first, and the first one\'s words never arrive', async () => {
    const finishers: ((v: { text: string }) => void)[] = [];
    read.mockImplementation(() => new Promise((res) => finishers.push(res)));
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await waitFor(() => expect(finishers).toHaveLength(1));
    // The file input is turned off while reading, so a second picture comes by paste.
    const box = screen.getByRole('textbox');
    await act(async () => {
      const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
      ev.clipboardData = { files: [png()], getData: () => '' };
      box.dispatchEvent(ev);
    });
    await waitFor(() => expect(finishers).toHaveLength(2));
    await act(async () => finishers[0]?.({ text: 'First picture' }));
    expect(box).toHaveValue('');
    await act(async () => finishers[1]?.({ text: 'Second picture' }));
    expect(box).toHaveValue('Second picture');
  });

  it('keeps what the person types while a picture is read', async () => {
    let finish: (v: { text: string }) => void = () => undefined;
    read.mockImplementation(() => new Promise((res) => (finish = res)));
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await screen.findByRole('button', { name: 'Cancel' });
    await user.type(screen.getByRole('textbox'), 'typed meanwhile');
    await act(async () => finish({ text: 'From the picture' }));
    expect(screen.getByRole('textbox')).toHaveValue('typed meanwhile\n\nFrom the picture');
  });

  it('focuses Cancel when reading starts, and the box when it is done, linked to the notice', async () => {
    let finish: (v: { text: string }) => void = () => undefined;
    read.mockImplementation(() => new Promise((res) => (finish = res)));
    await setup();
    await screen.findByRole('heading', { level: 1 });
    fireEvent.change(screen.getByLabelText('Add a screenshot'), { target: { files: [png()] } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
    await act(async () => finish({ text: 'Words' }));
    const box = screen.getByRole('textbox');
    await waitFor(() => expect(box).toHaveFocus());
    expect(box).toHaveAccessibleDescription(/Please read this over/);
    expect(screen.getByRole('status')).toHaveTextContent('Please read this over.');
  });

  it('focuses the picture button after an error', async () => {
    const { OcrError } = await import('@/lib/ocr/errors');
    read.mockRejectedValue(new OcrError('load_timeout'));
    const { user } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('The reader is taking too long to load. Check your internet');
    await waitFor(() => expect(screen.getByLabelText('Add a screenshot')).toHaveFocus());
  });

  it('stops reading and frees the preview when the person leaves the page', async () => {
    let aborted = false;
    read.mockImplementation(
      (_f: Blob, o: { signal: AbortSignal }) =>
        new Promise(() => o.signal.addEventListener('abort', () => (aborted = true))),
    );
    const { user, view } = await setup();
    await screen.findByRole('heading', { level: 1 });
    await choose(user);
    await screen.findByRole('button', { name: 'Cancel' });
    view.unmount();
    expect(aborted).toBe(true);
    expect(revoke).toHaveBeenCalledWith('blob:fake-1');
  });
});
