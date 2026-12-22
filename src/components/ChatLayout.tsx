import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cx } from '../classes.ts';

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
