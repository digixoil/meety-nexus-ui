import { Fragment, useState, type ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';
import { Button } from './Button.tsx';

/** Chooses the icon of a file. */
export type AttachmentKind =
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'text'
  | 'code'
  | 'pdf'
  | 'spreadsheet'
  | 'presentation'
  | 'archive'
  | 'file';

/**
 * `ready`: it can be opened. `uploading`: on its way, with `progress`. `failed`: not uploaded,
 * with `problem`. `lost`: it was there, and its content is gone: shown, never opened.
 */
export type AttachmentState = 'ready' | 'uploading' | 'failed' | 'lost';

export interface AttachmentCardProps extends FileActionProps {
  name: string;
  /** Such as "2.4 MB". */
  detail?: string;
  kind?: AttachmentKind;
  state?: AttachmentState;
  /** From 0 to 1 while uploading; without it the progress has no known end. */
  progress?: number;
  /** A small picture of it, in place of the icon of its kind: such as a picture chosen to send. */
  preview?: string;
  /** Where it is downloaded from, when `ready`. The browser saves it with `name`. */
  href?: string;
  /**
   * Opens it in a viewer, such as `FileViewer`: the card then opens it, and has buttons to download it
   * and, with `viewHref`, to open it in a tab.
   */
  onOpen?: () => void;
  /** Why it failed. */
  problem?: string;
  /** Such as cancelling an upload, or taking a file out before sending. */
  onRemove?: () => void;
  removeLabel?: string;
  /** Said of a lost file. */
  lostLabel?: string;
}

/** The buttons beside a file: open it in a tab of its own, and download it. */
export interface FileActionProps {
  /** Where the browser shows it, in a tab of its own; only for files that browsers show. */
  viewHref?: string;
  openLabel?: string;
  downloadLabel?: string;
}

/**
 * A file in a message or in the composer: its kind, name and size. Ready, it downloads, or with
 * `onOpen` opens in a viewer and has buttons to download it and open it in a tab.
 */
export function AttachmentCard({
  name,
  detail,
  kind = 'file',
  state = 'ready',
  progress,
  preview,
  href,
  onOpen,
  viewHref,
  openLabel,
  downloadLabel = 'Download',
  problem,
  onRemove,
  removeLabel = 'Remove',
  lostLabel = 'Not available',
}: AttachmentCardProps) {
  const lost = state === 'lost';
  const ready = state === 'ready';
  const note = lost ? lostLabel : state === 'failed' ? problem : detail;
  const percent =
    progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const described = (verb: string) => (detail ? `${verb} ${name}, ${detail}` : `${verb} ${name}`);
  // With a viewer or a tab to open it in, downloading is a button of its own.
  const separate = ready && href !== undefined && (onOpen !== undefined || viewHref !== undefined);
  const body = (
    <>
      {preview && !lost ? (
        <img className="mn-attachment-preview" src={preview} alt="" />
      ) : (
        <span className="mn-attachment-icon" aria-hidden="true">
          {lost ? lostIcon : kindIcons[kind]}
        </span>
      )}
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
      {ready && onOpen ? (
        <button
          type="button"
          className={cx(bareButton, focusRing, 'mn-attachment-open')}
          aria-label={described('Open')}
          onClick={onOpen}
        >
          {body}
        </button>
      ) : ready && href && !separate ? (
        <a
          className={cx('mn-attachment-open', focusRing)}
          href={href}
          download={name}
          aria-label={described(downloadLabel)}
        >
          {body}
          <span className="mn-attachment-download" aria-hidden="true">
            {downloadIcon}
          </span>
        </a>
      ) : (
        <span className="mn-attachment-open">{body}</span>
      )}
      {separate && (
        <span className="mn-attachment-actions">
          <FileActions
            name={name}
            href={href}
            viewHref={viewHref}
            openLabel={openLabel}
            downloadLabel={downloadLabel}
          />
        </span>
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

/** Small buttons: open in a tab (with `viewHref`) and download (with `href`). */
export function FileActions({
  name,
  href,
  viewHref,
  openLabel = 'Open in new tab',
  downloadLabel = 'Download',
}: FileActionProps & { name: string; href?: string | undefined }) {
  return (
    <>
      {viewHref && (
        <a
          className={cx('mn-file-action', focusRing)}
          href={viewHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${openLabel}: ${name}`}
          title={openLabel}
        >
          {openInTabIcon}
        </a>
      )}
      {href && (
        <a
          className={cx('mn-file-action', focusRing)}
          href={href}
          download={name}
          aria-label={`${downloadLabel}: ${name}`}
          title={downloadLabel}
        >
          {downloadIcon}
        </a>
      )}
    </>
  );
}

interface MediaAttachmentProps extends FileActionProps {
  /** The picture or video to show. */
  src: string;
  /** Also its text alternative. */
  name: string;
  /** Of the picture or video, to keep its place before it loads. */
  width?: number;
  height?: number;
  /**
   * Where it opens in a tab, without `onOpen`, and the address of the button that opens it in a tab.
   * Without it, `src`.
   */
  href?: string;
  /** Where it is downloaded from: a button that downloads it. */
  downloadHref?: string;
  /** Opens it in a viewer, such as `FileViewer`. A click with a modifier key still opens a tab. */
  onOpen?: () => void;
  /** Such as "2.4 MB", for the card shown when the preview cannot load. */
  detail?: string;
  lost?: boolean;
  lostLabel?: string;
  /** Loads the preview that failed again, from the same address. */
  retryLabel?: string;
}

export type ImageAttachmentProps = MediaAttachmentProps;
export type VideoAttachmentProps = MediaAttachmentProps;

/**
 * The preview of a picture in a message: opens in a viewer with `onOpen`, else in a tab of its own,
 * with buttons to open it in a tab and download it. If the preview cannot be loaded, the file shows as
 * a card that can still be downloaded; a lost one as a lost card.
 */
export function ImageAttachment(props: ImageAttachmentProps) {
  return (
    <MediaAttachment kind="image" {...props}>
      {(onError) => (
        <img
          src={props.src}
          alt={props.name}
          width={props.width}
          height={props.height}
          loading="lazy"
          decoding="async"
          onError={onError}
        />
      )}
    </MediaAttachment>
  );
}

/**
 * The preview of a video in a message: its first picture with a play sign. It plays in a viewer with
 * `onOpen`, else in a tab of its own. Loads only the start of the video until it is played.
 */
export function VideoAttachment(props: VideoAttachmentProps) {
  return (
    <MediaAttachment kind="video" {...props}>
      {(onError) => (
        <>
          {/* A preview only: it is played in the viewer, with controls and captions there. */}
          <video
            src={`${props.src}#t=0.1`}
            preload="metadata"
            muted
            playsInline
            tabIndex={-1}
            aria-hidden="true"
            width={props.width}
            height={props.height}
            onError={onError}
          />
          <span className="mn-media-play" aria-hidden="true">
            {playIcon}
          </span>
        </>
      )}
    </MediaAttachment>
  );
}

function MediaAttachment({
  kind,
  src,
  name,
  width,
  height,
  href,
  downloadHref,
  onOpen,
  viewHref,
  openLabel,
  downloadLabel,
  detail,
  lost = false,
  lostLabel,
  retryLabel = 'Retry',
  children,
}: MediaAttachmentProps & {
  kind: 'image' | 'video';
  children: (onError: () => void) => ReactNode;
}) {
  /** The address that failed: another one loads. */
  const [failed, setFailed] = useState<string | null>(null);
  /** Raised by Retry, so that the same address loads anew. */
  const [attempt, setAttempt] = useState(0);
  const broken = failed === src;
  const tab = viewHref ?? href ?? src;
  if (lost || broken) {
    const card = (
      <AttachmentCard
        name={name}
        detail={detail}
        kind={kind}
        state={lost ? 'lost' : 'ready'}
        href={downloadHref ?? href ?? src}
        viewHref={broken ? undefined : viewHref}
        openLabel={openLabel}
        downloadLabel={downloadLabel}
        lostLabel={lostLabel}
      />
    );
    return lost ? (
      card
    ) : (
      <div className="mn-media-failed">
        {card}
        <Button
          onClick={() => {
            setFailed(null);
            setAttempt((count) => count + 1);
          }}
        >
          {retryLabel}
        </Button>
      </div>
    );
  }
  return (
    <div
      className={cx('mn-media-attachment', `mn-media-attachment-${kind}`)}
      style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
    >
      <a
        className={cx('mn-media-open', focusRing)}
        href={tab}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${name}`}
        onClick={(event) => {
          // A modified click keeps the browser's meaning: a tab, a window, a download.
          if (
            !onOpen ||
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          event.preventDefault();
          onOpen();
        }}
      >
        <Fragment key={attempt}>{children(() => setFailed(src))}</Fragment>
      </a>
      {(onOpen || downloadHref) && (
        <span className="mn-media-actions">
          <FileActions
            name={name}
            href={downloadHref}
            viewHref={onOpen ? tab : undefined}
            openLabel={openLabel}
            downloadLabel={downloadLabel}
          />
        </span>
      )}
    </div>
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

export const kindIcons: Record<AttachmentKind, ReactNode> = {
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
  /** Lines of plain text. */
  text: svg(
    <>
      {sheet}
      {fold}
      <path d="M8 12h8M8 15h8M8 18h5" />
    </>,
  ),
  /** Angle brackets: source code and data such as JSON. */
  code: svg(
    <>
      {sheet}
      {fold}
      <path d="m10 12.5-2.5 2.5 2.5 2.5M14 12.5l2.5 2.5-2.5 2.5" />
    </>,
  ),
  /** A band across the sheet, as on a printed form. */
  pdf: svg(
    <>
      {sheet}
      {fold}
      <rect x="7" y="13" width="10" height="5" rx="1" />
    </>,
  ),
  /** A grid of cells. */
  spreadsheet: svg(
    <>
      {sheet}
      {fold}
      <path d="M8 12h8v7H8zM8 15.5h8M12 12v7" />
    </>,
  ),
  /** A screen on a stand. */
  presentation: svg(
    <>
      {sheet}
      {fold}
      <path d="M8 12h8v5H8zM12 17v2" />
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

/** A square with an arrow out of it: opens in a tab of its own. */
const openInTabIcon = svg(
  <path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />,
);

const playIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.5-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z" />
  </svg>
);

/** The icons of the file viewer. */
export const viewerIcons = {
  download: downloadIcon,
  openInTab: openInTabIcon,
  close: removeIcon,
  previous: svg(<path d="m15 18-6-6 6-6" />),
  next: svg(<path d="m9 18 6-6-6-6" />),
  /** Two sheets: copies. */
  copy: svg(
    <>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </>,
  ),
  /** A line that turns back: long lines wrap. */
  wrap: svg(<path d="M3 6h18M3 12h15a3 3 0 0 1 0 6h-4M16 16l-2 2 2 2M3 18h7" />),
  /** Four corners outward: opens larger. */
  expand: svg(<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />),
  kinds: kindIcons,
};

/** A paper clip: for the button that adds files. */
export const attachIcon = svg(
  <path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5" />,
);
