import type { ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { useSidebarFold } from './sidebarFold.ts';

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
  // Folded, only the pictures show: the name comes on hover.
  const { folded } = useSidebarFold();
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
      title={folded ? title : undefined}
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
