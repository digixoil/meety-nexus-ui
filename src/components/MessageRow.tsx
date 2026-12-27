import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

export interface MessageRowProps {
  author: string;
  /** A picture or initials, such as an Avatar of the size `compact`. */
  avatar?: ReactNode;
  /** The time as shown, and as `dateTime`. */
  time: string;
  dateTime: string;
  /** The same author shortly before: without picture and name, the time only on hover. */
  continued?: boolean;
  /** Such as "edited". */
  note?: ReactNode;
  /** On its way, or not sent. */
  pending?: boolean;
  /**
   * Small buttons: MessageAction. They appear on hover or keyboard focus; without a pointer that
   * hovers, when the message is tapped, until something else is tapped or one of them is used.
   */
  actions?: ReactNode;
  /** Over the message, below its actions, such as an EmojiPicker; the actions stay while it is there. */
  overlay?: ReactNode;
  /** Below the text: a thread summary, a problem, a question. */
  footer?: ReactNode;
  /** The text, or a form to change it. */
  children: ReactNode;
}

/** One message: picture, name and time, the text, and its actions on hover. */
export function MessageRow({
  author,
  avatar,
  time,
  dateTime,
  continued = false,
  note,
  pending = false,
  actions,
  overlay,
  footer,
  children,
}: MessageRowProps) {
  const row = useRef<HTMLElement>(null);
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    if (!chosen) return;
    const away = (event: PointerEvent) => {
      if (!(event.target instanceof Node && row.current?.contains(event.target))) setChosen(false);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setChosen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [chosen]);

  // A tap on the message itself chooses it; the CSS shows its buttons only on touch screens.
  // Keyboards reach the buttons with Tab, so the article needs no key handler of its own.
  const choose = ({ target }: MouseEvent<HTMLElement>) => {
    if (!actions || !(target instanceof Element)) return;
    if (target.closest('.mn-message-actions')) {
      setChosen(false); // One was used.
    } else if (
      !target.closest(interactive) &&
      !document.getSelection()?.toString() // Not while selecting text.
    ) {
      setChosen((was) => !was);
    }
  };

  return (
    <article
      ref={row}
      className={cx(
        'mn-message',
        continued && 'mn-message-continued',
        pending && 'mn-message-pending',
        overlay ? 'mn-message-open' : null,
        chosen && 'mn-message-chosen',
      )}
      aria-label={`${author}, ${time}`}
      onClick={choose}
    >
      <div className="mn-message-gutter">
        {continued ? (
          <time className="mn-message-hovertime" dateTime={dateTime}>
            {time}
          </time>
        ) : (
          avatar
        )}
      </div>
      <div className="mn-message-content">
        {!continued && (
          <div className="mn-message-meta">
            <span className="mn-message-author">{author}</span>
            <time dateTime={dateTime}>{time}</time>
            {note && <span className="mn-message-note">{note}</span>}
          </div>
        )}
        <div className="mn-message-body" dir="auto">
          {children}
          {continued && note && <span className="mn-message-note"> {note}</span>}
        </div>
        {footer}
      </div>
      {actions && (
        <div className="mn-message-actions" role="toolbar" aria-label="Message actions">
          {actions}
        </div>
      )}
      {overlay && <MessageOverlay>{overlay}</MessageOverlay>}
    </article>
  );
}

/** What does something of its own when tapped: tapping it does not choose the message. */
const interactive =
  'a, button, input, select, textarea, label, summary, [role="button"], .mn-message-overlay, .mn-format-codeframe';

/** Below the actions; above them if it would leave the scrolling messages at the bottom. */
function MessageOverlay({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  /** Above: how far from the bottom of the message, where the actions are below its text. */
  const [up, setUp] = useState<{ bottom?: number } | null>(null);
  useLayoutEffect(() => {
    const element = box.current;
    const area = element?.closest('.mn-chat-scroll') ?? null;
    if (!element || !area) return;
    const below = element.getBoundingClientRect().bottom > area.getBoundingClientRect().bottom;
    // Measured once when it opens, before the browser paints.
    if (!below) return;
    const row = element.closest('.mn-message');
    const actions = row?.querySelector('.mn-message-actions');
    // Actions below a long text: just above them, not above the whole message, out of sight.
    const underText = actions && getComputedStyle(actions).position === 'static';
    setUp(
      row && actions && underText
        ? {
            bottom: Math.round(
              row.getBoundingClientRect().bottom - actions.getBoundingClientRect().top + 4,
            ),
          }
        : {},
    );
  }, []);
  return (
    <div
      ref={box}
      className={cx('mn-message-overlay', up ? 'mn-message-overlay-up' : null)}
      style={up?.bottom === undefined ? undefined : { bottom: up.bottom }}
    >
      {children}
    </div>
  );
}

export interface MessageActionProps {
  /** The accessible name, also the tooltip. */
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
}

/** A small icon button in the actions of a message. */
export function MessageAction({
  label,
  icon,
  onClick,
  disabled,
  tone = 'default',
}: MessageActionProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        bareButton,
        focusRing,
        'mn-message-action',
        tone === 'danger' && 'mn-message-action-danger',
      )}
    >
      {icon}
    </button>
  );
}

export interface ThreadSummaryProps {
  /** Such as "3 replies". */
  replies: string;
  /** Such as "Last reply today at 10:03". */
  last?: string;
  /** Small pictures of who replied. */
  avatars?: ReactNode;
  onOpen: () => void;
}

/** Below a message with replies: opens its thread. */
export function ThreadSummary({ replies, last, avatars, onOpen }: ThreadSummaryProps) {
  return (
    <button
      type="button"
      className={cx(bareButton, focusRing, 'mn-thread-summary')}
      aria-label={last ? `${replies}, ${last}` : replies}
      onClick={onOpen}
    >
      {avatars && <span className="mn-thread-avatars">{avatars}</span>}
      <span className="mn-thread-replies">{replies}</span>
      {last && <span className="mn-thread-last">{last}</span>}
    </button>
  );
}

/** Between the messages of two days. */
export function DayDivider({ children }: { children: ReactNode }) {
  return (
    <div className="mn-day-divider" role="separator">
      <span>{children}</span>
    </div>
  );
}

/** Who is typing. Empty text: nobody; the line keeps its height, so nothing jumps. */
export function TypingIndicator({ children }: { children?: ReactNode }) {
  return (
    <div className="mn-typing" role="status" aria-live="polite">
      {children && (
        <>
          <span className="mn-typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>{children}</span>
        </>
      )}
    </div>
  );
}
