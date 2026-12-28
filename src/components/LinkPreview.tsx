import { cx, focusRing } from '../classes.ts';

export interface LinkPreviewProps {
  /** The address the preview is of; the whole card opens it. */
  href: string;
  /** Such as the name of the site, else its host. */
  site?: string;
  title?: string;
  description?: string;
  /** A picture of the page, from a source the application trusts (such as its own server). */
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  /** Takes the preview away, such as for the writer of the message. */
  onRemove?: () => void;
  removeLabel?: string;
}

const host = (href: string) => {
  try {
    return new URL(href).host;
  } catch {
    return href;
  }
};

/**
 * A preview of a linked page under a message: its site, title, description and picture. The texts
 * are shown as text, never as HTML; a picture wider than tall goes above the text, a small or square
 * one beside it.
 */
export function LinkPreview({
  href,
  site,
  title,
  description,
  image,
  imageWidth,
  imageHeight,
  onRemove,
  removeLabel = 'Remove preview',
}: LinkPreviewProps) {
  const wide =
    image !== undefined &&
    (imageWidth === undefined || imageHeight === undefined || imageWidth >= imageHeight * 1.4);
  return (
    <div className={cx('mn-linkpreview', wide && 'mn-linkpreview-wide')}>
      <a
        className={cx('mn-linkpreview-card', focusRing)}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {image && (
          <img
            className="mn-linkpreview-image"
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            {...(imageWidth && imageHeight ? { width: imageWidth, height: imageHeight } : {})}
          />
        )}
        <span className="mn-linkpreview-text">
          <span className="mn-linkpreview-site">{site || host(href)}</span>
          {title && <span className="mn-linkpreview-title">{title}</span>}
          {description && <span className="mn-linkpreview-description">{description}</span>}
        </span>
      </a>
      {onRemove && (
        <button
          type="button"
          className={cx('mn-linkpreview-remove', focusRing)}
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
