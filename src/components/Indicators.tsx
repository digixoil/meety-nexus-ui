import type { ComponentPropsWithRef, ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

/** A short label beside a name, such as "This device". */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <strong className="mn:ml-4 mn:rounded-[6px] mn:bg-selected mn:px-6 mn:py-1 mn:text-2xs mn:text-accent">
      {children}
    </strong>
  );
}

/** A state with a coloured dot, such as a connection. */
export function Status({ tone, children }: { tone: 'positive' | 'danger'; children: ReactNode }) {
  return (
    <p
      role="status"
      className="mn:m-0 mn:flex mn:items-center mn:gap-7 mn:text-sm mn:whitespace-nowrap mn:text-muted"
    >
      <i
        className={cx(
          'mn:size-8 mn:flex-none mn:rounded-full',
          tone === 'positive' ? 'mn:bg-positive' : 'mn:bg-danger',
        )}
      />
      {children}
    </p>
  );
}

export interface FilterChipProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'style' | 'aria-pressed'
> {
  pressed: boolean;
  /** A number to notice, such as unseen items. Shown when above zero. */
  count?: number;
}

/** One of a few filters: a button that stays pressed while its filter applies. */
export function FilterChip({
  pressed,
  count,
  type = 'button',
  children,
  ...props
}: FilterChipProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cx(
        bareButton,
        focusRing,
        'mn:inline-flex mn:min-h-32 mn:items-center mn:gap-7 mn:rounded-md mn:border mn:border-solid mn:px-13 mn:py-5',
        'mn:text-sm mn:font-heavy mn:whitespace-nowrap',
        pressed
          ? 'mn:border-accent mn:bg-selected mn:text-accent'
          : 'mn:border-border mn:text-muted',
      )}
      {...props}
    >
      {children}
      {/* A space for the accessible name; the flex box does not show it. */}
      {count !== undefined && count > 0 && ' '}
      {count !== undefined && count > 0 && (
        <span className="mn:rounded-[8px] mn:bg-danger-soft mn:px-5 mn:text-2xs mn:text-danger">
          {count}
        </span>
      )}
    </button>
  );
}
