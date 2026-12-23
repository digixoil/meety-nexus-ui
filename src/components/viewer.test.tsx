import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, test, vi } from 'vitest';
import { AttachmentCard, ImageAttachment, VideoAttachment } from './Attachments.tsx';
import { FileViewer, type ViewedFile } from './FileViewer.tsx';

// jsdom has no modal dialogs; see ConfirmDialog.test.tsx.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

const files: ViewedFile[] = [
  {
    key: '1',
    name: 'beach.png',
    detail: '2 MB',
    kind: 'image',
    src: '/f/1?inline',
    downloadHref: '/f/1',
    viewHref: '/f/1?inline',
  },
  { key: '2', name: 'clip.mp4', kind: 'video', src: '/f/2?inline', downloadHref: '/f/2' },
  { key: '3', name: 'song.mp3', kind: 'audio', src: '/f/3?inline' },
];

function Viewer({ start = 0, onClose = () => {} }: { start?: number; onClose?: () => void }) {
  const [index, setIndex] = useState<number | null>(start);
  return (
    <FileViewer
      files={files}
      index={index}
      onIndex={setIndex}
      onClose={() => {
        onClose();
        setIndex(null);
      }}
    />
  );
}

test('a picture can be opened in the viewer, in a tab and downloaded', async () => {
  const onOpen = vi.fn();
  render(
    <ImageAttachment src="/f/1?inline" name="beach.png" downloadHref="/f/1" onOpen={onOpen} />,
  );
  await userEvent.click(screen.getByRole('link', { name: 'Open beach.png' }));
  expect(onOpen).toHaveBeenCalledOnce();
  // A click with a modifier is the browser's: a tab.
  fireEvent.click(screen.getByRole('link', { name: 'Open beach.png' }), { ctrlKey: true });
  expect(onOpen).toHaveBeenCalledOnce();
  expect(screen.getByRole('link', { name: 'Open in new tab: beach.png' })).toHaveAttribute(
    'target',
    '_blank',
  );
  expect(screen.getByRole('link', { name: 'Download: beach.png' })).toHaveAttribute(
    'download',
    'beach.png',
  );
});

test('a video shows its start without sound, and plays in the viewer', async () => {
  const onOpen = vi.fn();
  const { container } = render(
    <VideoAttachment src="/f/2?inline" name="clip.mp4" downloadHref="/f/2" onOpen={onOpen} />,
  );
  const video = container.querySelector('video');
  expect(video).toHaveAttribute('preload', 'metadata');
  expect(video?.muted).toBe(true);
  await userEvent.click(screen.getByRole('link', { name: 'Open clip.mp4' }));
  expect(onOpen).toHaveBeenCalledOnce();
});

test('a card with a viewer opens it, and has buttons to open in a tab and to download', async () => {
  const onOpen = vi.fn();
  render(
    <AttachmentCard
      name="song.mp3"
      detail="4 MB"
      kind="audio"
      href="/f/3"
      viewHref="/f/3?inline"
      onOpen={onOpen}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open song.mp3, 4 MB' }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(screen.getByRole('link', { name: 'Open in new tab: song.mp3' })).toHaveAttribute(
    'href',
    '/f/3?inline',
  );
  expect(screen.getByRole('link', { name: 'Download: song.mp3' })).toHaveAttribute('href', '/f/3');
});

test('the viewer shows one file at a time, goes round with buttons and arrows, and closes', async () => {
  const onClose = vi.fn();
  render(<Viewer onClose={onClose} />);
  const viewer = screen.getByRole('dialog', { name: 'Files: beach.png' });
  expect(viewer).toHaveTextContent('2 MB · 1 / 3');
  expect(screen.getByRole('img', { name: 'beach.png' })).toHaveAttribute('src', '/f/1?inline');
  expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Open in new tab: beach.png' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('dialog', { name: 'Files: clip.mp4' })).toHaveTextContent('2 / 3');
  expect(screen.queryByRole('link', { name: /Open in new tab/ })).toBeNull();

  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
  expect(screen.getByLabelText('song.mp3')).toHaveAttribute('src', '/f/3?inline');
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
  expect(screen.getByRole('dialog', { name: 'Files: beach.png' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(screen.getByRole('dialog', { name: 'Files: song.mp3' })).toBeInTheDocument();

  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(onClose).toHaveBeenCalledOnce();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a file that cannot be shown says so and can still be downloaded', () => {
  render(<Viewer />);
  fireEvent.error(screen.getByRole('img', { name: 'beach.png' }));
  expect(screen.getByRole('status')).toHaveTextContent('This file cannot be shown here.');
  expect(screen.getByRole('link', { name: 'Download: beach.png' })).toBeInTheDocument();
});

test('a preview that failed loads from another address, and again with Retry', async () => {
  const { rerender, container } = render(<ImageAttachment src="/f/1?a" name="cat.png" />);
  fireEvent.error(screen.getByRole('img', { name: 'cat.png' }));
  expect(screen.queryByRole('img')).toBeNull();
  rerender(<ImageAttachment src="/f/1?b" name="cat.png" />);
  expect(screen.getByRole('img', { name: 'cat.png' })).toHaveAttribute('src', '/f/1?b');

  fireEvent.error(screen.getByRole('img', { name: 'cat.png' }));
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('img', { name: 'cat.png' })).toHaveAttribute('src', '/f/1?b');

  rerender(<VideoAttachment src="/f/2?a" name="clip.mp4" />);
  const video = () => container.querySelector('video');
  if (!video()) throw new Error('no video');
  fireEvent.error(video() as HTMLVideoElement);
  expect(video()).toBeNull();
  rerender(<VideoAttachment src="/f/2?b" name="clip.mp4" />);
  expect(video()).toHaveAttribute('src', '/f/2?b#t=0.1');
});

test('in the viewer a file that failed loads again with Retry, or from another address', async () => {
  render(<Viewer />);
  fireEvent.error(screen.getByRole('img', { name: 'beach.png' }));
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('img', { name: 'beach.png' })).toBeInTheDocument();

  fireEvent.error(screen.getByRole('img', { name: 'beach.png' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(screen.getByRole('status')).toHaveTextContent('This file cannot be shown here.'); // Same address.
});

test('the focus goes back to where it was, also when the viewer opens again', async () => {
  function Page() {
    const [index, setIndex] = useState<number | null>(null);
    return (
      <>
        <button type="button" onClick={() => setIndex(0)}>
          Show
        </button>
        <FileViewer files={files} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />
      </>
    );
  }
  render(<Page />);
  const show = screen.getByRole('button', { name: 'Show' });
  for (let round = 0; round < 2; round++) {
    await userEvent.click(show);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(show).toHaveFocus();
  }
});
