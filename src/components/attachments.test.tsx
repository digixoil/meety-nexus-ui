import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { AttachmentCard, AttachmentList, ImageAttachment } from './Attachments.tsx';
import { Composer } from './Composer.tsx';

const file = (name: string) => new File(['x'], name, { type: 'text/plain' });

test('a ready file downloads with its name; a lost one stays, greyed, and cannot be opened', () => {
  render(
    <AttachmentList>
      <AttachmentCard name="plan.pdf" detail="2.4 MB" kind="document" href="/files/1" />
      <AttachmentCard name="old.zip" detail="1 MB" kind="archive" state="lost" href="/files/2" />
    </AttachmentList>,
  );
  const link = screen.getByRole('link', { name: 'Download plan.pdf, 2.4 MB' });
  expect(link).toHaveAttribute('href', '/files/1');
  expect(link).toHaveAttribute('download', 'plan.pdf');

  const lost = screen.getByRole('group', { name: 'old.zip, Not available' });
  expect(lost).toHaveAttribute('aria-disabled', 'true');
  expect(lost).toHaveTextContent('Not available');
  expect(screen.queryByRole('link', { name: /old\.zip/ })).toBeNull();
});

test('uploading shows its progress and can be cancelled; a failed one says why', () => {
  const onRemove = vi.fn();
  render(
    <>
      <AttachmentCard
        name="a.txt"
        state="uploading"
        progress={0.42}
        onRemove={onRemove}
        removeLabel="Cancel"
      />
      <AttachmentCard name="b.txt" state="failed" problem="Too large." />
    </>,
  );
  expect(screen.getByRole('progressbar', { name: 'Uploading a.txt' })).toHaveAttribute(
    'value',
    '42',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cancel a.txt' }));
  expect(onRemove).toHaveBeenCalled();
  expect(screen.getByRole('group', { name: 'b.txt' })).toHaveTextContent('Too large.');
});

test('an image opens in a tab; when its preview fails it is still a file to download', () => {
  render(
    <ImageAttachment
      src="/files/3?preview"
      href="/files/3"
      name="cat.png"
      detail="80 KB"
      width={4}
      height={3}
    />,
  );
  const open = screen.getByRole('link', { name: 'Open cat.png' });
  expect(open).toHaveAttribute('target', '_blank');
  fireEvent.error(screen.getByRole('img', { name: 'cat.png' }));
  expect(screen.getByRole('link', { name: 'Download cat.png, 80 KB' })).toHaveAttribute(
    'href',
    '/files/3',
  );
});

test('a lost image is a lost card', () => {
  render(<ImageAttachment src="/files/4" name="gone.png" lost />);
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByRole('group', { name: 'gone.png, Not available' })).toBeInTheDocument();
});

test('composer: files come by the button, by dropping and by pasting', () => {
  const onAttach = vi.fn();
  const { container } = render(
    <Composer label="New message" onSend={() => undefined} onAttach={onAttach} />,
  );
  expect(screen.getByRole('button', { name: 'Attach files' })).toBeInTheDocument();
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('no file input');
  fireEvent.change(input, { target: { files: [file('a.txt')] } });
  expect(onAttach).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'a.txt' })]);

  const form = screen.getByLabelText('New message').closest('form');
  if (!form) throw new Error('no form');
  fireEvent.drop(form, { dataTransfer: { types: ['Files'], files: [file('b.txt')] } });
  expect(onAttach).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'b.txt' })]);

  fireEvent.paste(screen.getByLabelText('New message'), {
    clipboardData: { files: [file('c.txt')] },
  });
  expect(onAttach).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'c.txt' })]);
});

test('composer: with files it sends without text, and waits while they upload', () => {
  const onSend = vi.fn();
  const { rerender } = render(<Composer label="New message" onSend={onSend} attached waiting />);
  const send = screen.getByRole('button', { name: 'Send' });
  expect(send).toBeDisabled();
  rerender(<Composer label="New message" onSend={onSend} attached />);
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledWith('');
});

test("composer: without onAttach there is no button, and pasted files stay the browser's", () => {
  render(<Composer label="New message" onSend={() => undefined} />);
  expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
  const pasted = fireEvent.paste(screen.getByLabelText('New message'), {
    clipboardData: { files: [file('d.txt')] },
  });
  expect(pasted).toBe(true); // Not prevented.
});

test('a file can show a small picture of itself in place of its icon, but not when lost', () => {
  const { container, rerender } = render(
    <AttachmentCard
      name="beach.png"
      kind="image"
      state="uploading"
      preview="data:image/png;base64,AA=="
    />,
  );
  expect(container.querySelector('img.mn-attachment-preview')).toHaveAttribute(
    'src',
    'data:image/png;base64,AA==',
  );
  expect(container.querySelector('.mn-attachment-icon')).toBeNull();
  rerender(
    <AttachmentCard
      name="beach.png"
      kind="image"
      state="lost"
      preview="data:image/png;base64,AA=="
    />,
  );
  expect(container.querySelector('img')).toBeNull();
});

function pointer(coarse: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: coarse && query === '(pointer: coarse)',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

test('on a touch screen there are buttons for photos and videos and for files; with a mouse one', () => {
  try {
    pointer(true);
    const onAttach = vi.fn();
    const { container, unmount } = render(
      <Composer label="New message" onSend={() => undefined} onAttach={onAttach} />,
    );
    expect(screen.getByRole('button', { name: 'Photos and videos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Files' })).toBeInTheDocument();
    const inputs = [...container.querySelectorAll<HTMLInputElement>('input[type="file"]')];
    expect(inputs.map((input) => input.getAttribute('accept'))).toEqual(['image/*,video/*', null]);
    fireEvent.change(inputs[0] as HTMLInputElement, { target: { files: [file('a.jpg')] } });
    expect(onAttach).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'a.jpg' })]);
    unmount();

    pointer(false);
    render(<Composer label="New message" onSend={() => undefined} onAttach={onAttach} />);
    expect(
      screen.getAllByRole('button').map((button) => button.getAttribute('aria-label')),
    ).not.toContain('Photos and videos');
    expect(screen.getByRole('button', { name: 'Attach files' })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});
