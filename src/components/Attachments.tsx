import { useState, type ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

/** Chooses the icon of a file. */
export type AttachmentKind = 'image' | 'video' | 'audio' | 'document' | 'archive' | 'file';

/**
 * `ready`: it can be opened. `uploading`: on its way, with `progress`. `failed`: not uploaded,
 * with `problem`. `lost`: it was there, and its content is gone: shown, never opened.
 */
export type AttachmentState = 'ready' | 'uploading' | 'failed' | 'lost';

export interface AttachmentCardProps {
  name: string;
  /** Such as "2.4 MB". */
  detail?: string;
  kind?: AttachmentKind;
  state?: AttachmentState;
  /** From 0 to 1 while uploading; without it the progress has no known end. */
  progress?: number;
  /** Where it is downloaded from, when `ready`. The browser saves it with `name`. */
  href?: string;
  /** Why it failed. */
  problem?: string;
  /** Such as cancelling an upload, or taking a file out before sending. */
  onRemove?: () => void;
  removeLabel?: string;
  /** Said of a lost file. */
  lostLabel?: string;
}

/** A file in a message or in the composer: its kind, name and size, and a download when ready. */
export function AttachmentCard({
  name,
  detail,
  kind = 'file',
  state = 'ready',
  progress,
  href,
  problem,
  onRemove,
  removeLabel = 'Remove',
  lostLabel = 'Not available',
}: AttachmentCardProps) {
  const lost = state === 'lost';
  const note = lost ? lostLabel : state === 'failed' ? problem : detail;
  const percent =
    progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const body = (
    <>
      <span className="mn-attachment-icon" aria-hidden="true">
        {lost ? lostIcon : kindIcons[kind]}
      </span>
      <span className="mn-attachment-text">
        <span className="mn-attachment-name" dir="auto">
          {name}
        </span>
        {note && <span className="mn-attachment-detail">{note}</span>}
      </span>
    </>
  );
  return (
    <div
      className={cx('mn-attachment', `mn-attachment-${state}`)}
      role="group"
      aria-label={lost ? `${name}, ${lostLabel}` : name}
      aria-disabled={lost || undefined}
    >
      {state === 'ready' && href ? (
        <a
          className={cx('mn-attachment-open', focusRing)}
          href={href}
          download={name}
          aria-label={detail ? `Download ${name}, ${detail}` : `Download ${name}`}
        >
          {body}
          <span className="mn-attachment-download" aria-hidden="true">
            {downloadIcon}
          </span>
        </a>
      ) : (
        <span className="mn-attachment-open">{body}</span>
      )}
      {state === 'uploading' && (
        <progress
          className="mn-attachment-progress"
          aria-label={`Uploading ${name}`}
          max={100}
          value={percent}
        />
      )}
      {onRemove && (
        <button
          type="button"
          className={cx(bareButton, focusRing, 'mn-attachment-remove')}
          aria-label={`${removeLabel} ${name}`}
          title={removeLabel}
          onClick={onRemove}
        >
          {removeIcon}
        </button>
      )}
    </div>
  );
}

export interface ImageAttachmentProps {
  /** The preview to show. */
  src: string;
  /** Also its text alternative. */
  name: string;
  /** Of the image, to keep its place before it loads. */
  width?: number;
  height?: number;
  /** Opens the whole image; without it the preview itself is opened. */
  href?: string;
  /** Such as "2.4 MB", for the card shown when the preview cannot load. */
  detail?: string;
  lost?: boolean;
  lostLabel?: string;
}

/**
 * The preview of an image in a message, opened in a tab of its own. If the preview cannot be
 * loaded, the file shows as a card that can still be downloaded; a lost one as a lost card.
 */
export function ImageAttachment({
  src,
  name,
  width,
  height,
  href,
  detail,
  lost = false,
  lostLabel,
}: ImageAttachmentProps) {
  const [broken, setBroken] = useState(false);
  if (lost || broken) {
    return (
      <AttachmentCard
        name={name}
        detail={detail}
        kind="image"
        state={lost ? 'lost' : 'ready'}
        href={href ?? src}
        lostLabel={lostLabel}
      />
    );
  }
  return (
    <a
      className={cx('mn-image-attachment', focusRing)}
      href={href ?? src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${name}`}
      style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
    >
      <img
        src={src}
        alt={name}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
      />
    </a>
  );
}

/** The files of a message, or of the composer: previews and cards, wrapping. */
export function AttachmentList({
  label = 'Files',
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="mn-attachments" role="group" aria-label={label}>
      {children}
    </div>
  );
}

const svg = (paths: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {paths}
  </svg>
);

const sheet = <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />;
const fold = <path d="M14 2v6h6" />;

const kindIcons: Record<AttachmentKind, ReactNode> = {
  file: svg(
    <>
      {sheet}
      {fold}
    </>,
  ),
  document: svg(
    <>
      {sheet}
      {fold}
      <path d="M8 13h8M8 17h6" />
    </>,
  ),
  image: svg(
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
    </>,
  ),
  video: svg(
    <>
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <path d="m22 8-6 4 6 4z" />
    </>,
  ),
  audio: svg(
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>,
  ),
  archive: svg(
    <>
      <rect x="3" y="3" width="18" height="5" rx="1" />
      <path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4" />
    </>,
  ),
};

const lostIcon = svg(
  <>
    {sheet}
    {fold}
    <path d="m9.5 12.5 5 5M14.5 12.5l-5 5" />
  </>,
);

const downloadIcon = svg(<path d="M12 3v12M7 10l5 5 5-5M5 21h14" />);

const removeIcon = svg(<path d="M18 6 6 18M6 6l12 12" />);

/** A paper clip: for the button that adds files. */
export const attachIcon = svg(
  <path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5" />,
);
