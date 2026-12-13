import type { ComponentPropsWithRef, ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

export interface IconButtonProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'style' | 'children'
> {
  /** The accessible name, also shown as a tooltip unless `title` is given. */
  label: string;
  icon: ReactNode;
  /** `compact` fits into a row of a list. */
  size?: 'regular' | 'compact';
  /** `favourite` colours the icon when the button is pressed. */
  tone?: 'default' | 'favourite';
}

const sizes = {
  regular: 'mn:size-36 mn:rounded-sm mn:[&_svg]:size-20',
  compact: 'mn:h-34 mn:w-32 mn:rounded-sm mn:[&_svg]:size-17',
};

/** A button that shows only an icon. */
export function IconButton({
  label,
  icon,
  size = 'regular',
  tone = 'default',
  title = label,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={title}
      className={cx(
        bareButton,
        focusRing,
        'mn:inline-grid mn:shrink-0 mn:place-items-center mn:text-muted mn:[&_svg]:shrink-0',
        'mn:enabled:hover:bg-hover mn:enabled:hover:text-text',
        tone === 'favourite' &&
          'mn:aria-pressed:text-favourite mn:aria-pressed:enabled:hover:text-favourite mn:aria-pressed:[&_svg]:fill-current',
        sizes[size],
      )}
      {...props}
    >
      {icon}
    </button>
  );
}
