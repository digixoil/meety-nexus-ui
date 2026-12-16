import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { Button } from './Button.tsx';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` for what cannot be undone; the focus then starts on Cancel. */
  tone?: 'default' | 'danger';
  /** Runs inside the click, so that it may open windows or play sound. */
  onConfirm: () => void;
  /** Cancel, Escape, or a click beside the dialog. */
  onCancel: () => void;
  /** While the confirmed work runs: the buttons wait, and closing is not possible. */
  busy?: boolean;
}

/** Whether a click hit the backdrop. The backdrop belongs to the dialog element, and so do the
 * padding and the gaps inside the box: only the position tells them apart. */
function isBeside({ target, currentTarget, clientX, clientY }: MouseEvent<HTMLDialogElement>) {
  if (target !== currentTarget) {
    return false;
  }
  const box = currentTarget.getBoundingClientRect();
  return clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom;
}

/**
 * Asks before an action. A native modal dialog: the browser keeps the focus inside, makes the rest of
 * the page inert, closes it with Escape and shows it above everything. Nothing is moved to another
 * place in the document, so the theme of its place applies, and no style element is added (it works
 * under a strict Content Security Policy). The focus returns to where it was.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const safe = tone === 'danger';
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) {
      return;
    }
    const before = document.activeElement;
    element.showModal();
    // React does not write `autofocus` into the page, so the browser would pick the first button.
    (safe ? cancel : confirm).current?.focus();
    return () => {
      element.close();
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus();
      }
    };
  }, [open, safe]);

  if (!open) {
    return null;
  }
  return (
    <dialog
      ref={dialog}
      className="mn-root mn-dialog"
      aria-labelledby={titleId}
      aria-describedby={children ? textId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) {
          onCancel();
        }
      }}
      onClick={(event) => {
        if (!busy && isBeside(event)) {
          onCancel();
        }
      }}
    >
      <h2 id={titleId} className="mn:m-0 mn:text-lg mn:font-heavy">
        {title}
      </h2>
      {children && (
        <div id={textId} className="mn:mt-8 mn:text-muted">
          {children}
        </div>
      )}
      <div className="mn:mt-20 mn:flex mn:flex-wrap mn:justify-end mn:gap-8">
        <Button ref={cancel} disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          ref={confirm}
          variant={safe ? 'danger' : 'primary'}
          disabled={busy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
