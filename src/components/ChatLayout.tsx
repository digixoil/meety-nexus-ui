import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { cx } from '../classes.ts';
import { SidebarFoldContext } from './sidebarFold.ts';

/** The width of the sidebar and whether it is folded to its pictures. */
export interface SidebarSize {
  width: number;
  folded: boolean;
}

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
  /** The size to begin with, such as the one kept from last time. */
  sidebarSize?: SidebarSize;
  /** After the user has resized, folded or unfolded the sidebar: to keep it. */
  onSidebarSize?: (size: SidebarSize) => void;
  /** The accessible name of the divider that resizes the sidebar. */
  resizeLabel?: string;
}

/** Sidebar widths in pixels: the narrowest unfolded, the widest, the default and folded. */
export const sidebarWidths = { min: 220, max: 560, initial: 300, folded: 76 } as const;
/** Dragged narrower than this, the sidebar folds. */
const foldBelow = 160;
/** What the open conversation keeps at least, in pixels. */
const mainAtLeast = 360;
/** One arrow key resizes so much. */
const step = 24;
/** Where one pane fits, nothing is resized or folded (as in the style sheet). */
const onePane = '(max-width: 640px)';

const clampWidth = (width: number, max: number) =>
  Math.round(Math.min(Math.max(width, sidebarWidths.min), Math.max(sidebarWidths.min, max)));

function useMatches(query: string) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const changed = () => setMatches(list.matches);
    changed();
    list.addEventListener('change', changed);
    return () => list.removeEventListener('change', changed);
  }, [query]);
  return matches;
}

/**
 * Conversations at the start, the open one in the middle and a thread at the end. The middle takes
 * the room; each pane scrolls by itself. A divider resizes the sidebar by pointer or arrow keys;
 * dragged narrow, double-clicked or with Enter it folds to the pictures (see `useSidebarFold`).
 * Narrower windows show the thread instead of the conversation, and phones one pane: `shown`.
 */
export function ChatLayout({
  sidebar,
  sidebarLabel,
  main,
  side,
  sideLabel = 'Thread',
  shown,
  top,
  sidebarSize,
  onSidebarSize,
  resizeLabel = 'Resize the list',
}: ChatLayoutProps) {
  const [size, setSize] = useState<SidebarSize>(() => ({
    width: clampWidth(sidebarSize?.width ?? sidebarWidths.initial, sidebarWidths.max),
    folded: sidebarSize?.folded ?? false,
  }));
  const layout = useRef<HTMLDivElement>(null);
  /** Where a drag began, its width then, and the unfolded width to come back to if it folds. */
  const drag = useRef<{ x: number; width: number; keep: number; rtl: boolean } | null>(null);
  const sidebarId = useId();
  const single = useMatches(onePane);
  const folded = size.folded && !single;

  const widest = () =>
    Math.min(sidebarWidths.max, (layout.current?.clientWidth || Infinity) - mainAtLeast);
  const change = (next: SidebarSize, done: boolean) => {
    setSize(next);
    if (done) onSidebarSize?.(next);
  };
  const fold = useMemo(
    () => ({
      folded,
      foldable: !single,
      toggle: () => {
        const next = { ...size, folded: !size.folded };
        setSize(next);
        onSidebarSize?.(next);
      },
    }),
    [folded, single, size, onSidebarSize],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      x: event.clientX,
      width: size.folded ? sidebarWidths.folded : size.width,
      keep: size.width,
      rtl: getComputedStyle(event.currentTarget).direction === 'rtl',
    };
  };
  const dragged = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return size;
    const moved = (event.clientX - from.x) * (from.rtl ? -1 : 1);
    const width = from.width + moved;
    return width < foldBelow
      ? { width: from.keep, folded: true }
      : { width: clampWidth(width, widest()), folded: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) change(dragged(event), false);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const next = dragged(event);
    drag.current = null;
    change(next, true);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const wider = rtl ? 'ArrowLeft' : 'ArrowRight';
    const narrower = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: SidebarSize | null = null;
    if (event.key === 'Enter' || event.key === ' ') next = { ...size, folded: !size.folded };
    else if (event.key === 'Home') next = { ...size, folded: true };
    else if (event.key === 'End') next = { width: clampWidth(widest(), widest()), folded: false };
    else if (event.key === wider)
      next = size.folded
        ? { ...size, folded: false }
        : { width: clampWidth(size.width + step, widest()), folded: false };
    else if (event.key === narrower)
      next =
        size.folded || size.width <= sidebarWidths.min
          ? { ...size, folded: true }
          : { width: clampWidth(size.width - step, widest()), folded: false };
    if (!next) return;
    event.preventDefault();
    change(next, true);
  };

  const style = {
    '--mn-chat-sidebar': `${folded ? sidebarWidths.folded : size.width}px`,
  } as CSSProperties;

  return (
    <div
      ref={layout}
      style={style}
      className={cx(
        'mn-chat-layout',
        side ? 'mn-chat-with-side' : null,
        folded && 'mn-chat-folded',
        `mn-chat-shows-${shown}`,
      )}
    >
      {top && <div className="mn-chat-top">{top}</div>}
      <nav id={sidebarId} className="mn-chat-sidebar" aria-label={sidebarLabel}>
        <SidebarFoldContext.Provider value={fold}>{sidebar}</SidebarFoldContext.Provider>
      </nav>
      <div
        role="separator"
        tabIndex={0}
        className="mn-chat-divider"
        aria-label={resizeLabel}
        aria-controls={sidebarId}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={sidebarWidths.max}
        aria-valuenow={folded ? 0 : size.width}
        aria-valuetext={folded ? 'Folded' : `${size.width} px`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={fold.toggle}
        onKeyDown={onKeyDown}
      />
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
