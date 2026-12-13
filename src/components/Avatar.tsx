import { cx } from '../classes.ts';
import { initials, toneOf } from './initials.ts';

export interface AvatarProps {
  /** The initials come from it. */
  name: string;
  /** Picks the tone, for example the id of a person; `accent` uses the theme's accent colour. */
  toneKey?: string | 'accent';
  /** `compact` for rows of long lists, `small` for the navigation. */
  size?: 'regular' | 'compact' | 'small' | 'large';
  shape?: 'rounded' | 'round';
  title?: string;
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
 * Initials in a tile. Decorative: the name is told elsewhere. The letters come from the style sheet,
 * so that they are no part of the text around it, and no inline style is needed.
 */
export function Avatar({
  name,
  toneKey = name,
  size = 'regular',
  shape = 'rounded',
  title,
}: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      title={title}
      data-initials={initials(name)}
      className={cx(
        'mn:grid mn:shrink-0 mn:place-items-center mn:before:content-[attr(data-initials)]',
        sizes[size],
        shape === 'round'
          ? 'mn:rounded-full'
          : size === 'large'
            ? 'mn:rounded-3xl'
            : size === 'compact'
              ? 'mn:rounded-lg'
              : 'mn:rounded-xl',
        toneKey === 'accent' ? 'mn:bg-selected mn:text-accent' : tones[toneOf(toneKey)],
      )}
    />
  );
}
