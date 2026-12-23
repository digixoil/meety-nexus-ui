import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { FileActions, viewerIcons } from './Attachments.tsx';
import { Button } from './Button.tsx';

/** A file that the viewer shows or plays. */
export interface ViewedFile {
  /** Stays the same for the file. */
  key: string;
  name: string;
  /** Such as "2.4 MB". */
  detail?: string;
  kind: 'image' | 'video' | 'audio';
  /** Where the browser loads it from to show or play it. */
  src: string;
  /** Where it is downloaded from. */
  downloadHref?: string;
  /** Where the browser shows it in a tab of its own. */
  viewHref?: string;
}

export interface FileViewerProps {
  files: readonly ViewedFile[];
  /** The file shown; `null` closes the viewer. */
  index: number | null;
  onIndex: (index: number) => void;
  /** The close button, Escape, or a click beside the file. */
  onClose: () => void;
  closeLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  openLabel?: string;
  downloadLabel?: string;
  /** Said when the file cannot be shown or played here. */
  failedLabel?: string;
  /** Loads a file that failed again, from the same address. */
  retryLabel?: string;
  /** Names the viewer: "Files". */
  label?: string;
}

/**
 * Shows pictures and plays video and sound, one at a time, above the page: a native modal dialog,
 * dark whatever the theme. Arrows and buttons go to the other files; buttons open the file in a tab
 * and download it. The focus returns to where it was.
 */
export function FileViewer({
  files,
  index,
  onIndex,
  onClose,
  closeLabel = 'Close',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  openLabel,
  downloadLabel,
  failedLabel = 'This file cannot be shown here.',
  retryLabel = 'Retry',
  label = 'Files',
}: FileViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const open = index !== null && index >= 0 && index < files.length;
  /** Which file at which address failed: another address, or another file, loads again. */
  const [failed, setFailed] = useState<string | null>(null);
  /** Raised by Retry, so that the same address loads anew. */
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) {
      return;
    }
    const before = document.activeElement;
    element.showModal();
    close.current?.focus();
    return () => {
      element.close();
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus();
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }
  const file = files[index];
  if (!file) {
    return null;
  }
  const many = files.length > 1;
  const go = (step: number) => onIndex((index + step + files.length) % files.length);
  const keys = (event: KeyboardEvent<HTMLDialogElement>) => {
    // Video and sound use the arrows themselves, and so do the fields of the page.
    if (
      !many ||
      event.target instanceof HTMLMediaElement ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const backwards = getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 : -1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      go(event.key === 'ArrowLeft' ? backwards : -backwards);
    }
  };
  const beside = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };
  const source = `${file.key}\n${file.src}`;
  const broken = failed === source;
  const fail = () => setFailed(source);
  const key = `${file.key}-${attempt}`;

  return (
    <dialog
      ref={dialog}
      className="mn-root mn-viewer"
      aria-label={`${label}: ${file.name}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={keys}
    >
      <header className="mn-viewer-bar">
        <span className="mn-viewer-title">
          <span className="mn-viewer-name" dir="auto">
            {file.name}
          </span>
          {(file.detail || many) && (
            <span className="mn-viewer-detail">
              {[file.detail, many ? `${index + 1} / ${files.length}` : undefined]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </span>
        <span className="mn-viewer-actions">
          <FileActions
            name={file.name}
            href={file.downloadHref}
            viewHref={file.viewHref}
            openLabel={openLabel}
            downloadLabel={downloadLabel}
          />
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
      <div className="mn-viewer-stage" onClick={beside}>
        {broken ? (
          <div className="mn-viewer-failed">
            <p className="mn-viewer-failed-text" role="status">
              {failedLabel}
            </p>
            <Button
              onClick={() => {
                setFailed(null);
                setAttempt((count) => count + 1);
              }}
            >
              {retryLabel}
            </Button>
          </div>
        ) : file.kind === 'image' ? (
          <img key={key} src={file.src} alt={file.name} onError={fail} />
        ) : file.kind === 'video' ? (
          <video key={key} src={file.src} controls autoPlay playsInline onError={fail} />
        ) : (
          <div className="mn-viewer-audio">
            <span className="mn-viewer-audio-icon" aria-hidden="true">
              {viewerIcons.kinds.audio}
            </span>
            <audio
              key={key}
              src={file.src}
              controls
              autoPlay
              aria-label={file.name}
              onError={fail}
            />
          </div>
        )}
        {many && (
          <>
            <button
              type="button"
              className={cx(bareButton, focusRing, 'mn-viewer-step', 'mn-viewer-previous')}
              aria-label={previousLabel}
              title={previousLabel}
              onClick={() => go(-1)}
            >
              {viewerIcons.previous}
            </button>
            <button
              type="button"
              className={cx(bareButton, focusRing, 'mn-viewer-step', 'mn-viewer-next')}
              aria-label={nextLabel}
              title={nextLabel}
              onClick={() => go(1)}
            >
              {viewerIcons.next}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
