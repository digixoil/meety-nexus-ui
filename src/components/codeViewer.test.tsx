import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, expect, test, vi } from 'vitest';
import { CodeViewer, type ViewedCode } from './CodeViewer.tsx';
import { MessageText } from './MessageText.tsx';

// jsdom has no modal dialogs; see ConfirmDialog.test.tsx.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

/** A message with code blocks and the viewer they open in. */
function Message({ text, onCopy }: { text: string; onCopy: (text: string) => Promise<void> }) {
  const [code, setCode] = useState<ViewedCode | null>(null);
  return (
    <>
      <MessageText text={text} onOpenCode={setCode} />
      <CodeViewer code={code} onClose={() => setCode(null)} onCopy={onCopy} />
    </>
  );
}

test('a code block opens by its button or a click, with its language, lines, copy and wrap', async () => {
  const onCopy = vi.fn(() => Promise.resolve());
  render(<Message text={'See:\n```cs\nvar a = 1;\nvar b = 2;\n```'} onCopy={onCopy} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open the code' }));
  const viewer = screen.getByRole('dialog', { name: 'C#' });
  expect(viewer).toHaveTextContent('2 lines');
  expect(viewer.querySelectorAll('.mn-codeviewer-line')).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
  expect(onCopy).toHaveBeenCalledWith('var a = 1;\nvar b = 2;');
  expect(await screen.findByText('Copied.')).toBeInTheDocument();

  const wrap = screen.getByRole('button', { name: 'Wrap lines' });
  expect(wrap).toHaveAttribute('aria-pressed', 'false'); // A wide window.
  fireEvent.click(wrap);
  expect(wrap).toHaveAttribute('aria-pressed', 'true');
  expect(viewer.querySelector('pre')).toHaveClass('mn-codeviewer-wrap');

  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();

  // A click on the block itself opens it too; one without a language is called Code.
  fireEvent.click(document.querySelector('.mn-format-codeblock') as Element);
  expect(screen.getByRole('dialog', { name: 'C#' })).toBeInTheDocument();
});

test('a failed copy says how to copy instead; a block without a language is Code', async () => {
  render(<Message text={'```\nls -la\n```'} onCopy={() => Promise.reject(new Error('denied'))} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open the code' }));
  expect(screen.getByRole('dialog', { name: 'Code' })).toHaveTextContent('1 line');
  fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
  expect(await screen.findByText('Select the code to copy it.')).toBeInTheDocument();
});

test('without onOpenCode, code blocks stay as they were: no button, nothing opens', () => {
  render(<MessageText text={'```\nx\n```'} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(document.querySelector('pre')).toHaveClass('mn-format-block', 'mn-format-codeblock');
  expect(document.querySelector('pre')).toHaveAttribute('tabindex', '0'); // It scrolls, also by keys.
});

test('a long code block shows its first lines and a button for all of them', () => {
  const onOpenCode = vi.fn();
  const long = Array.from({ length: 30 }, (_, n) => `line ${n}`).join('\n');
  render(<MessageText text={`\`\`\`\n${long}\n\`\`\``} onOpenCode={onOpenCode} />);
  fireEvent.click(screen.getByRole('button', { name: 'Show all 30 lines' }));
  expect(onOpenCode).toHaveBeenCalledWith({ text: long });
  // Twelve lines or fewer: no such button.
  render(<MessageText text={'```\na\nb\n```'} onOpenCode={onOpenCode} />);
  expect(screen.getAllByRole('button', { name: /^Show all/ })).toHaveLength(1);
});

test('Download saves the code as a file named after its language, and frees its address', () => {
  vi.useFakeTimers();
  const made: Blob[] = [];
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: (blob: Blob) => (made.push(blob), 'blob:code'),
    revokeObjectURL: vi.fn(),
  });
  const saved: { href: string; download: string }[] = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ href: this.href, download: this.download });
  });
  render(<Message text={'```csharp\nvar a = 1;\n```'} onCopy={() => Promise.resolve()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open the code' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download' }));
  expect(saved).toEqual([{ href: 'blob:code', download: 'code.cs' }]);
  expect(made[0]?.type).toBe('text/plain;charset=utf-8');
  vi.advanceTimersByTime(1_000);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:code');
  click.mockRestore();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('a text file shows its name and language, and downloads the file itself', () => {
  const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(
    <CodeViewer
      code={{
        text: '{\n  "a": 1\n}',
        language: 'json',
        name: 'settings.json',
        downloadHref: '/files/1',
      }}
      onClose={() => {}}
      onCopy={() => Promise.resolve()}
    />,
  );
  const viewer = screen.getByRole('dialog', { name: 'settings.json' });
  expect(viewer).toHaveTextContent('JSON · 3 lines');
  fireEvent.click(screen.getByRole('button', { name: 'Download' }));
  const link = clicked.mock.contexts[0] as HTMLAnchorElement;
  expect([link.getAttribute('href'), link.download]).toEqual(['/files/1', 'settings.json']);
  clicked.mockRestore();
});
