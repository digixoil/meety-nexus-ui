import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, focusRingWithin } from '../classes.ts';

export interface SearchFieldProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'className' | 'style' | 'type'
> {
  /** The accessible name of the field. */
  label: string;
  /** Shown before the field; decorative. */
  icon?: ReactNode;
  /** A key hint such as "Ctrl K", hidden on small screens. */
  shortcut?: string;
}

/** A search field. Control it with `value` and `onChange` like a native input; `ref` reaches it. */
export function SearchField({ label, icon, shortcut, ...props }: SearchFieldProps) {
  return (
    <label
      className={cx(
        'mn:flex mn:items-center mn:gap-8 mn:rounded-md mn:border mn:border-solid mn:border-border mn:bg-surface mn:px-10 mn:text-muted',
        'mn:[&_svg]:size-20 mn:[&_svg]:shrink-0',
        focusRingWithin,
      )}
    >
      {icon}
      <input
        type="search"
        aria-label={label}
        className="mn:m-0 mn:min-h-40 mn:w-full mn:min-w-0 mn:border-0 mn:bg-transparent mn:px-10 mn:py-8 mn:[font:inherit] mn:text-text mn:outline-0"
        {...props}
      />
      {shortcut && (
        <kbd className="mn:rounded-xs mn:border mn:border-solid mn:border-border mn:px-4 mn:py-2 mn:[font-family:inherit] mn:text-2xs mn:whitespace-nowrap mn:max-[560px]:hidden">
          {shortcut}
        </kbd>
      )}
    </label>
  );
}
