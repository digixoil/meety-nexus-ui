import { useEffect, useRef, useState } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { viewerIcons } from './Attachments.tsx';

/** A code block to show: its text and the language written after its opening fence. */
export interface ViewedCode {
  text: string;
  language?: string;
  /** For a text file: its name, shown as the title and given to the download. */
  name?: string;
  /** For a text file: where the file itself is downloaded from, instead of the text shown. */
  downloadHref?: string;
}

export interface CodeViewerProps {
  /** The code shown; `null` closes the viewer. */
  code: ViewedCode | null;
  /** The close button or Escape. */
  onClose: () => void;
  /** Copies the text, as the application does. */
  onCopy: (text: string) => Promise<void>;
  closeLabel?: string;
  copyLabel?: string;
  /** Said for a moment after copying. */
  copiedLabel?: string;
  /** Said when copying failed. */
  copyFailedLabel?: string;
  wrapLabel?: string;
  downloadLabel?: string;
  /** The title without a language. */
  label?: string;
  /** "12 lines". */
  linesLabel?: (count: number) => string;
}

/** Where lines wrap from the start: one pane, as on phones. */
const narrow = '(max-width: 640px)';

/**
 * Shows a code block above the page, as `FileViewer` shows pictures: a native modal dialog, in the
 * colours of the theme, with line numbers that are not copied. Buttons copy the code, wrap long lines and
 * download it as a file named after its language. The focus returns to where it was.
 */
export function CodeViewer({
  code,
  onClose,
  onCopy,
  closeLabel = 'Close',
  copyLabel = 'Copy',
  copiedLabel = 'Copied.',
  copyFailedLabel = 'Select the code to copy it.',
  wrapLabel = 'Wrap lines',
  downloadLabel = 'Download',
  label = 'Code',
  linesLabel = (count) => (count === 1 ? '1 line' : `${count} lines`),
}: CodeViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [wrap, setWrap] = useState(() => !!globalThis.matchMedia?.(narrow).matches);
  const [said, setSaid] = useState('');
  const open = code !== null;

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) {
      return;
    }
    const before = document.activeElement;
    element.showModal();
    close.current?.focus();
    setSaid('');
    return () => {
      element.close();
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus();
      }
    };
  }, [open]);

  if (!code) {
    return null;
  }
  const lines = code.text.split('\n');
  const language = languageName(code.language);
  // The text itself, as a file, made when asked for: its address lives only for the download.
  const download = () => {
    if (code.downloadHref) {
      const link = document.createElement('a');
      link.href = code.downloadHref;
      link.download = code.name ?? '';
      link.click();
      return;
    }
    const address = URL.createObjectURL(
      new Blob([code.text], { type: 'text/plain;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = address;
    link.download = code.name ?? `code.${extension(code.language)}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 1_000);
  };
  const copy = () =>
    void onCopy(code.text).then(
      () => setSaid(copiedLabel),
      () => setSaid(copyFailedLabel),
    );

  return (
    <dialog
      ref={dialog}
      className="mn-root mn-viewer mn-codeviewer"
      aria-label={code.name ?? language ?? label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="mn-viewer-bar">
        <span className="mn-viewer-title">
          <span className="mn-viewer-name">{code.name ?? language ?? label}</span>
          <span className="mn-viewer-detail">
            {code.name && language ? `${language} · ` : ''}
            {linesLabel(lines.length)}
            {said && (
              <>
                {' · '}
                <span role="status">{said}</span>
              </>
            )}
          </span>
        </span>
        <span className="mn-viewer-actions">
          <button
            type="button"
            className={cx(bareButton, focusRing, 'mn-file-action')}
            aria-label={copyLabel}
            title={copyLabel}
            onClick={copy}
          >
            {viewerIcons.copy}
          </button>
          <button
            type="button"
            className={cx(bareButton, focusRing, 'mn-file-action')}
            aria-label={wrapLabel}
            aria-pressed={wrap}
            title={wrapLabel}
            onClick={() => setWrap((was) => !was)}
          >
            {viewerIcons.wrap}
          </button>
          <button
            type="button"
            className={cx(bareButton, focusRing, 'mn-file-action')}
            aria-label={downloadLabel}
            title={downloadLabel}
            onClick={download}
          >
            {viewerIcons.download}
          </button>
          <button
            ref={close}
            type="button"
            className={cx(bareButton, focusRing, 'mn-file-action')}
            aria-label={closeLabel}
            title={closeLabel}
            onClick={onClose}
          >
            {viewerIcons.close}
          </button>
        </span>
      </header>
      {/* Focusable: it scrolls, also by keys. */}
      <pre className={cx('mn-codeviewer-code', wrap && 'mn-codeviewer-wrap')} tabIndex={0}>
        <code>
          {lines.map((line, n) => (
            <span key={n} className="mn-codeviewer-line">
              {line}
              {n < lines.length - 1 ? '\n' : null}
            </span>
          ))}
        </code>
      </pre>
    </dialog>
  );
}

/** The usual names of languages, by the words people write after the fence. */
const languages: Record<string, { name: string; extension: string }> = {
  bash: { name: 'Shell', extension: 'sh' },
  c: { name: 'C', extension: 'c' },
  'c#': { name: 'C#', extension: 'cs' },
  'c++': { name: 'C++', extension: 'cpp' },
  cpp: { name: 'C++', extension: 'cpp' },
  cs: { name: 'C#', extension: 'cs' },
  csharp: { name: 'C#', extension: 'cs' },
  css: { name: 'CSS', extension: 'css' },
  diff: { name: 'Diff', extension: 'diff' },
  dockerfile: { name: 'Dockerfile', extension: 'dockerfile' },
  go: { name: 'Go', extension: 'go' },
  html: { name: 'HTML', extension: 'html' },
  java: { name: 'Java', extension: 'java' },
  javascript: { name: 'JavaScript', extension: 'js' },
  js: { name: 'JavaScript', extension: 'js' },
  json: { name: 'JSON', extension: 'json' },
  jsx: { name: 'JSX', extension: 'jsx' },
  kotlin: { name: 'Kotlin', extension: 'kt' },
  kt: { name: 'Kotlin', extension: 'kt' },
  md: { name: 'Markdown', extension: 'md' },
  markdown: { name: 'Markdown', extension: 'md' },
  powershell: { name: 'PowerShell', extension: 'ps1' },
  ps1: { name: 'PowerShell', extension: 'ps1' },
  py: { name: 'Python', extension: 'py' },
  python: { name: 'Python', extension: 'py' },
  rs: { name: 'Rust', extension: 'rs' },
  rust: { name: 'Rust', extension: 'rs' },
  sh: { name: 'Shell', extension: 'sh' },
  shell: { name: 'Shell', extension: 'sh' },
  sql: { name: 'SQL', extension: 'sql' },
  swift: { name: 'Swift', extension: 'swift' },
  ts: { name: 'TypeScript', extension: 'ts' },
  tsx: { name: 'TSX', extension: 'tsx' },
  typescript: { name: 'TypeScript', extension: 'ts' },
  xml: { name: 'XML', extension: 'xml' },
  yaml: { name: 'YAML', extension: 'yaml' },
  yml: { name: 'YAML', extension: 'yaml' },
};

/** The name to show: a known language by its usual name, another as written. */
const languageName = (language?: string) =>
  language ? (languages[language.toLowerCase()]?.name ?? language) : undefined;

/** A file ending: of a known language, else `txt`, so that nothing typed names a strange file. */
const extension = (language?: string) =>
  (language && languages[language.toLowerCase()]?.extension) || 'txt';
