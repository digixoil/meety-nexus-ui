import { useRef, useSyncExternalStore } from 'react';
import { attachIcon, kindIcons } from './Attachments.tsx';
import { IconButton } from './IconButton.tsx';

export interface AttachButtonsProps {
  /** The chosen files; not called when none were chosen. */
  onAttach: (files: File[]) => void;
  disabled?: boolean;
  /** With a mouse, the one button: any file. */
  attachLabel?: string;
  /** On a touch screen, the button for the photo library. */
  mediaLabel?: string;
  /** On a touch screen, the button for any file. */
  filesLabel?: string;
}

const touchQuery = '(pointer: coarse)';

const touchScreen = () => typeof matchMedia === 'function' && matchMedia(touchQuery).matches;

function onPointerChange(listener: () => void) {
  if (typeof matchMedia !== 'function') {
    return () => undefined;
  }
  const query = matchMedia(touchQuery);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

/**
 * Buttons that choose files. On a touch screen there are two: photos and videos, which opens the photo library with its
 * albums on phones, and any file. With a mouse one is enough, as the file dialog shows both.
 */
export function AttachButtons({
  onAttach,
  disabled = false,
  attachLabel = 'Attach files',
  mediaLabel = 'Photos and videos',
  filesLabel = 'Files',
}: AttachButtonsProps) {
  const touch = useSyncExternalStore(onPointerChange, touchScreen, () => false);
  const media = useRef<HTMLInputElement>(null);
  const any = useRef<HTMLInputElement>(null);
  const picker = (ref: typeof media, accept?: string) => (
    <input
      ref={ref}
      type="file"
      multiple
      hidden
      tabIndex={-1}
      aria-hidden="true"
      {...(accept ? { accept } : {})}
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        event.target.value = ''; // The same file can be chosen again.
        if (files.length > 0) onAttach(files);
      }}
    />
  );
  return (
    <>
      {touch && (
        <>
          <IconButton
            label={mediaLabel}
            icon={kindIcons.image}
            size="compact"
            disabled={disabled}
            onClick={() => media.current?.click()}
          />
          {picker(media, 'image/*,video/*')}
        </>
      )}
      <IconButton
        label={touch ? filesLabel : attachLabel}
        icon={attachIcon}
        size="compact"
        disabled={disabled}
        onClick={() => any.current?.click()}
      />
      {picker(any)}
    </>
  );
}
