import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { IconButton } from './IconButton.tsx';

export interface ChatLayoutProps {
  /** The conversations, at the start. */
  sidebar: ReactNode;
  sidebarLabel: string;
  /** The open conversation. */
  main: ReactNode;
  /** A thread beside the conversation, at the end. */
  side?: ReactNode;
  sideLabel?: string;
  /** Where only one pane fits, the one that is shown. */
  shown: 'sidebar' | 'main' | 'side';
  /** Spans all panes above them, for example notices. */
  top?: ReactNode;
}

/**
 * Conversations at the start, the open one in the middle and a thread at the end. The middle takes
 * the room; each pane scrolls by itself. Narrower windows show the thread instead of the
 * conversation, and phones one pane: `shown`.
 */
export function ChatLayout({
  sidebar,
  sidebarLabel,
  main,
  side,
  sideLabel = 'Thread',
  shown,
  top,
}: ChatLayoutProps) {
  return (
    <div
      className={cx('mn-chat-layout', side ? 'mn-chat-with-side' : null, `mn-chat-shows-${shown}`)}
    >
      {top && <div className="mn-chat-top">{top}</div>}
      <nav className="mn-chat-sidebar" aria-label={sidebarLabel}>
        {sidebar}
      </nav>
      <div className="mn-chat-main">{main}</div>
      {side && (
        <aside className="mn-chat-side" aria-label={sideLabel}>
          {side}
        </aside>
      )}
    </div>
  );
}

export interface ChatPaneProps {
  /** The accessible name, such as the name of the conversation. */
  label: string;
  header: ReactNode;
  /** The messages, oldest first. */
  children: ReactNode;
  /** Below the messages, at the bottom: the composer and who is typing. */
  footer?: ReactNode;
  /**
   * Changes when something new is at the end, such as the ID of the newest message. The pane then
   * shows the end, if it showed the end before or if `ownNews` is set.
   */
  endKey?: string | number | null;
  /** The new end is the user's own: shown in any case. */
  ownNews?: boolean;
  /**
   * Short contents start at the top, with the footer just below them, as in a thread. Without
   * it they sit at the bottom, just above the footer.
   */
  start?: boolean;
}

/** How close to the end still counts as "at the end", in pixels. */
const nearEnd = 80;

/**
 * A conversation or a thread: a header, the messages and the composer at the bottom. The messages
 * scroll; the newest one is just above the composer, and short conversations stay at the bottom.
 */
export function ChatPane({
  label,
  header,
  children,
  footer,
  endKey,
  ownNews,
  start = false,
}: ChatPaneProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  /** Until the first messages are there, it shows the end. */
  const first = useRef(true);

  // Before the browser paints: no flicker at the top.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && (atEnd.current || ownNews || first.current)) {
      element.scrollTop = element.scrollHeight;
    }
    if (endKey !== undefined && endKey !== null) first.current = false;
    // Only for news at the end; older messages above keep the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endKey]);

  return (
    <section className={cx('mn-chat-pane', start ? 'mn-chat-pane-start' : null)} aria-label={label}>
      <header className="mn-chat-header">{header}</header>
      <div
        ref={scroller}
        className="mn-chat-scroll"
        onScroll={(event) => {
          const element = event.currentTarget;
          atEnd.current = element.scrollHeight - element.scrollTop - element.clientHeight < nearEnd;
        }}
      >
        <div className="mn-chat-messages">{children}</div>
      </div>
      {footer && <div className="mn-chat-footer">{footer}</div>}
    </section>
  );
}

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
  'a, button, input, select, textarea, label, summary, [role="button"], .mn-message-overlay';

/** Below the actions; above them if it would leave the scrolling messages at the bottom. */
function MessageOverlay({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    const element = box.current;
    const area = element?.closest('.mn-chat-scroll') ?? null;
    if (!element || !area) return;
    const below = element.getBoundingClientRect().bottom > area.getBoundingClientRect().bottom;
    // Measured once when it opens, before the browser paints.
    if (below) setUp(true);
  }, []);
  return (
    <div ref={box} className={cx('mn-message-overlay', up ? 'mn-message-overlay-up' : null)}>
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

export interface ComposerProps {
  /** The accessible name of the field. */
  label: string;
  placeholder?: string;
  /** Called with the text; the field is emptied. Text of spaces only is not sent. */
  onSend: (text: string) => void;
  /** While the user types, on every change that leaves text. */
  onTyping?: () => void;
  maxLength?: number;
  sendLabel?: string;
  sendIcon?: ReactNode;
  disabled?: boolean;
  /** Changing it empties the field, for example for another conversation. */
  resetKey?: string;
}

/** The height up to which the field grows with its text, in pixels. */
const tallest = 200;

const sendArrow = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 2 11 13" />
    <path d="m22 2-7 20-4-9-9-4z" />
  </svg>
);

/** A field to write a message: Enter sends, Shift+Enter starts a new line, and it grows with the text. */
export function Composer({
  label,
  placeholder,
  onSend,
  onTyping,
  maxLength,
  sendLabel = 'Send',
  sendIcon = sendArrow,
  disabled = false,
  resetKey,
}: ComposerProps) {
  const [text, setText] = useState('');
  const [key, setKey] = useState(resetKey);
  const field = useRef<HTMLTextAreaElement>(null);
  if (key !== resetKey) {
    setKey(resetKey);
    setText('');
  }

  // Before the browser paints, so that the field does not jump.
  useLayoutEffect(() => {
    const element = field.current;
    if (element) {
      element.style.height = 'auto';
      element.style.height = `${Math.min(element.scrollHeight, tallest)}px`;
    }
  }, [text]);

  const send = (event?: FormEvent) => {
    event?.preventDefault();
    if (text.trim() && !disabled) {
      onSend(text);
      setText('');
    }
  };
  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    if (event.target.value.trim()) onTyping?.();
  };
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      send(event);
    }
  };

  return (
    <form className="mn-composer" onSubmit={send}>
      <textarea
        ref={field}
        aria-label={label}
        placeholder={placeholder}
        rows={1}
        dir="auto"
        value={text}
        maxLength={maxLength}
        disabled={disabled}
        onChange={change}
        onKeyDown={keyDown}
      />
      <IconButton
        type="submit"
        label={sendLabel}
        icon={sendIcon}
        size="compact"
        disabled={disabled || !text.trim()}
      />
    </form>
  );
}

export interface AvatarStackProps {
  /** Small pictures, such as Avatars of the size `small`; the first is in front. */
  children: ReactNode;
  /** More people than shown: "+N". */
  more?: number;
}

/** A few people of a conversation, overlapping. Decorative: name them in the text beside it. */
export function AvatarStack({ children, more = 0 }: AvatarStackProps) {
  return (
    <span className="mn-avatar-stack" aria-hidden="true">
      {children}
      {more > 0 && <span className="mn-avatar-more">+{more}</span>}
    </span>
  );
}

export interface ConversationItemProps {
  title: string;
  /** The newest message, in one line. */
  preview?: string;
  /** The people, such as an AvatarStack or one Avatar. */
  avatars?: ReactNode;
  /** Of the newest message, as shown. */
  time?: string;
  /** Unread messages; above 99 it says "99+". */
  unread?: number;
  selected?: boolean;
  onSelect: () => void;
}

/** One conversation in the list: its people, its name, the newest message and what is unread. */
export function ConversationItem({
  title,
  preview,
  avatars,
  time,
  unread = 0,
  selected = false,
  onSelect,
}: ConversationItemProps) {
  return (
    <button
      type="button"
      className={cx(
        bareButton,
        focusRing,
        'mn-conversation',
        selected && 'mn-conversation-selected',
        unread > 0 && 'mn-conversation-unread',
      )}
      aria-current={selected ? 'true' : undefined}
      aria-label={unread > 0 ? `${title}, ${unread} unread` : title}
      onClick={onSelect}
    >
      <span className="mn-conversation-avatars">{avatars}</span>
      <span className="mn-conversation-text">
        <span className="mn-conversation-title">{title}</span>
        {preview && (
          <span className="mn-conversation-preview" dir="auto">
            {preview}
          </span>
        )}
      </span>
      <span className="mn-conversation-end">
        {time && <span className="mn-conversation-time">{time}</span>}
        {unread > 0 && (
          <span className="mn-conversation-badge">{unread > 99 ? '99+' : unread}</span>
        )}
      </span>
    </button>
  );
}
