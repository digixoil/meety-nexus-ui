import { useEffect, useRef, type KeyboardEvent } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

export interface ReactionChip {
  emoji: string;
  count: number;
  /** The own user put it there: pressing takes it away. */
  mine: boolean;
  /** The accessible name and tooltip, such as "👍 Ann and Ben". */
  label: string;
}

export interface ReactionBarProps {
  reactions: readonly ReactionChip[];
  /** Puts the emoji on the message, or takes it away when it is the own one. */
  onToggle: (emoji: string) => void;
  /** Opens a picker for another emoji; without it there is no such button. */
  onAdd?: () => void;
  disabled?: boolean;
}

/** The emoji on a message, each with its count; the own ones are marked. */
export function ReactionBar({ reactions, onToggle, onAdd, disabled }: ReactionBarProps) {
  if (reactions.length === 0) return null;
  return (
    <div className="mn-reactions" role="group" aria-label="Reactions">
      {reactions.map(({ emoji, count, mine, label }) => (
        <button
          key={emoji}
          type="button"
          aria-pressed={mine}
          aria-label={label}
          title={label}
          disabled={disabled}
          onClick={() => onToggle(emoji)}
          className={cx(bareButton, focusRing, 'mn-reaction', mine && 'mn-reaction-mine')}
        >
          <span className="mn-reaction-emoji" aria-hidden="true">
            {emoji}
          </span>
          <span className="mn-reaction-count" aria-hidden="true">
            {count}
          </span>
        </button>
      ))}
      {onAdd && (
        <button
          type="button"
          aria-label="Add reaction"
          title="Add reaction"
          disabled={disabled}
          onClick={onAdd}
          className={cx(bareButton, focusRing, 'mn-reaction', 'mn-reaction-add')}
        >
          <AddReactionIcon />
        </button>
      )}
    </div>
  );
}

/** A face with a plus: for the button that opens the picker. */
export function AddReactionIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <path d="M9 9h.01M15 9h.01" />
      <path d="M19 2v6M16 5h6" />
    </svg>
  );
}

export interface EmojiGroup {
  name: string;
  emoji: readonly string[];
}

/** A short choice, as in most chats: the frequent ones first. */
export const defaultEmoji: readonly EmojiGroup[] = [
  { name: 'Frequent', emoji: ['👍', '❤️', '😂', '🎉', '👀', '✅', '🙏', '🔥'] },
  {
    name: 'Smileys',
    emoji: [
      '😀',
      '😄',
      '😊',
      '🙂',
      '😉',
      '😍',
      '🥰',
      '😎',
      '🤔',
      '😮',
      '😢',
      '😭',
      '😅',
      '😬',
      '🙃',
      '😴',
    ],
  },
  {
    name: 'Hands',
    emoji: ['👏', '🙌', '👋', '🤝', '👌', '✌️', '🤞', '💪', '👎', '☝️'],
  },
  {
    name: 'Things',
    emoji: ['💯', '⭐', '💡', '📌', '📅', '☕', '🍕', '🎂', '🚀', '⚠️', '❌', '❓', '➕', '🆗'],
  },
];

export interface EmojiPickerProps {
  onPick: (emoji: string) => void;
  /** On Escape, and on a click outside. */
  onClose: () => void;
  groups?: readonly EmojiGroup[];
}

/** Emoji in a row of the picker: as `.mn-emoji-grid` in Reactions.css. */
const columns = 8;

/** The buttons of the picker in its rows, as they are shown: each group starts a new row. */
function rowsOf(panel: HTMLElement): HTMLButtonElement[][] {
  return [...panel.querySelectorAll('.mn-emoji-grid')].flatMap((grid) => {
    const buttons = [...grid.querySelectorAll<HTMLButtonElement>('button')];
    return Array.from({ length: Math.ceil(buttons.length / columns) }, (_, row) =>
      buttons.slice(row * columns, (row + 1) * columns),
    );
  });
}

/** The button an arrow key leads to: left and right through all, up and down to the same column. */
function nextButton(panel: HTMLElement, key: string): HTMLButtonElement | undefined {
  const rows = rowsOf(panel);
  const focused = document.activeElement;
  const row = rows.findIndex((buttons) => buttons.some((button) => button === focused));
  const current = rows[row];
  if (!current) return rows[0]?.[0];
  const column = current.findIndex((button) => button === focused);
  const clamp = (at: number, length: number) => Math.min(length - 1, Math.max(0, at));
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const all = rows.flat();
    const at = all.findIndex((button) => button === focused) + (key === 'ArrowRight' ? 1 : -1);
    return all[clamp(at, all.length)];
  }
  const target = rows[clamp(row + (key === 'ArrowDown' ? 1 : -1), rows.length)] ?? current;
  return target[Math.min(column, target.length - 1)];
}

const arrows = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/**
 * A small panel of emoji. It takes the focus, and gives it back to where it was when it closes;
 * arrows move between the emoji as they are shown.
 */
export function EmojiPicker({ onPick, onClose, groups = defaultEmoji }: EmojiPickerProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Node && panel.current?.contains(event.target))) close.current();
    };
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      // Its buttons are gone: back to the button that opened it, unless the user went elsewhere.
      const lost = document.activeElement === null || document.activeElement === document.body;
      if (lost && before?.isConnected) before.focus();
    };
  }, []);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (!arrows.has(event.key) || !panel.current) return;
    const next = nextButton(panel.current, event.key);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  return (
    <div
      ref={panel}
      className="mn-emoji-picker"
      role="dialog"
      aria-label="Choose an emoji"
      onKeyDown={keys}
    >
      {groups.map(({ name, emoji }) => (
        <section key={name} aria-label={name}>
          <h3 className="mn-emoji-group">{name}</h3>
          <div className="mn-emoji-grid">
            {emoji.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={item}
                onClick={() => onPick(item)}
                className={cx(bareButton, focusRing, 'mn-emoji')}
              >
                {item}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
