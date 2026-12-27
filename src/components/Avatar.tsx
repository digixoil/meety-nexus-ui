import { useState } from 'react';
import { cx } from '../classes.ts';
import { initials, toneOf } from './initials.ts';

export interface AvatarProps {
  /** The initials come from it. */
  name: string;
  /** Picks the tone, for example the id of a person; `accent` uses the theme's accent colour. */
  toneKey?: string | 'accent';
  /** `compact` for rows of long lists, `small` for the navigation. */
  size?: 'regular' | 'compact' | 'small' | 'large';
  /**
   * `round` for people, `rounded` (the default) for conversations such as groups and channels,
   * `square` with sharper corners for programs such as apps and bots.
   */
  shape?: 'rounded' | 'round' | 'square';
  title?: string;
  /** The address of a square picture. The initials stay if there is none, or if it does not load. */
  picture?: string;
  /** A dot for "connected". It is only for the eye: say it in the text beside it, too. */
  online?: boolean;
}

const tones = [
  'mn:bg-tone-0 mn:text-on-tone-0',
  'mn:bg-tone-1 mn:text-on-tone-1',
  'mn:bg-tone-2 mn:text-on-tone-2',
  'mn:bg-tone-3 mn:text-on-tone-3',
  'mn:bg-tone-4 mn:text-on-tone-4',
];

const sizes = {
  compact: 'mn:size-36 mn:font-heavy mn:tracking-[0.3px]',
  small: 'mn:size-38 mn:text-sm mn:font-black',
  regular: 'mn:size-40 mn:font-heavy mn:tracking-[0.3px]',
  large: 'mn:size-82 mn:text-avatar mn:font-heavy mn:tracking-[0.3px]',
};

/**
 * A picture or initials in a tile. Decorative: the name is told elsewhere. The letters come from the
 * style sheet, so that they are no part of the text around it, and no inline style is needed.
 */
export function Avatar({
  name,
  toneKey = name,
  size = 'regular',
  shape = 'rounded',
  title,
  picture,
  online = false,
}: AvatarProps) {
  /** The address that did not load: another one gets its own attempt. */
  const [broken, setBroken] = useState<string>();
  const shown = picture && picture !== broken ? picture : undefined;
  return (
    <span
      aria-hidden="true"
      title={title}
      data-initials={shown ? undefined : initials(name)}
      className={cx(
        'mn:relative mn:grid mn:shrink-0 mn:place-items-center',
        !shown && 'mn:before:content-[attr(data-initials)]',
        sizes[size],
        shape === 'round'
          ? 'mn:rounded-full'
          : shape === 'square'
            ? size === 'large'
              ? 'mn:rounded-lg'
              : 'mn:rounded-xs'
            : size === 'large'
              ? 'mn:rounded-3xl'
              : size === 'compact'
                ? 'mn:rounded-lg'
                : 'mn:rounded-xl',
        toneKey === 'accent' ? 'mn:bg-selected mn:text-accent' : tones[toneOf(toneKey)],
      )}
    >
      {shown && (
        <img
          src={shown}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="mn:block mn:size-full mn:rounded-[inherit] mn:object-cover"
          onError={() => setBroken(shown)}
        />
      )}
      {online && (
        <i
          data-online=""
          className={cx(
            'mn:absolute mn:rounded-full mn:border-2 mn:border-solid mn:border-canvas mn:bg-positive',
            size === 'large'
              ? 'mn:-right-1 mn:-bottom-1 mn:size-18'
              : 'mn:-right-3 mn:-bottom-3 mn:size-12',
          )}
        />
      )}
    </span>
  );
}
