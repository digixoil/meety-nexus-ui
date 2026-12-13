import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button.tsx';

export interface InlineConfirmProps {
  /** The accessible name of the question, such as the action. */
  label: string;
  /** The question. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` for what cannot be undone; the focus then starts on Cancel. */
  tone?: 'default' | 'danger';
  /** Runs inside the click. */
  onConfirm: () => void;
  onCancel: () => void;
  /** The confirm button waits, for example while there is no connection. */
  confirmDisabled?: boolean;
}

/**
 * Asks in place, below what it is about: for questions that need no modal dialog. Show it while the
 * answer is open. The focus moves into it, and back to where it was when it goes, if that element is
 * shown again (hide the trigger with `hidden` rather than removing it).
 */
export function InlineConfirm({
  label,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  onCancel,
  confirmDisabled = false,
}: InlineConfirmProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const safe = tone === 'danger';
  // Taken while rendering, before the page hides the trigger and the browser drops its focus.
  const [before] = useState(() =>
    typeof document === 'undefined' ? null : document.activeElement,
  );

  useEffect(() => {
    (safe ? cancel : confirm).current?.focus();
    return () => {
      // After the question is gone: only if the focus would be lost otherwise.
      const now = document.activeElement;
      if (
        (now === null || now === document.body) &&
        before instanceof HTMLElement &&
        before.isConnected
      ) {
        before.focus();
      }
    };
    // The focus moves once, when the question appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="group"
      aria-label={label}
      className="mn:mt-14 mn:rounded-[12px] mn:border mn:border-solid mn:border-border mn:bg-surface mn:p-14"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <p className="mn:m-0">{children}</p>
      <div className="mn:mt-8 mn:flex mn:flex-wrap mn:gap-8">
        <Button
          ref={confirm}
          variant={safe ? 'danger' : 'primary'}
          disabled={confirmDisabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
        <Button ref={cancel} onClick={onCancel}>
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
