import type { ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

/** A heading above a list with an optional count at its end. */
export function ListHeader({ children, count }: { children: ReactNode; count?: ReactNode }) {
  return (
    <div className="mn-list-header mn:mt-16 mn:mb-9 mn:flex mn:items-center mn:justify-between mn:text-sm mn:font-bold mn:text-muted">
      <span>{children}</span>
      {count !== undefined && count !== null && (
        <small className="mn:text-xs mn:font-bold">{count}</small>
      )}
    </div>
  );
}

/** A list of PersonRow. */
export function PersonList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="mn:m-0 mn:list-none mn:p-0">
      {children}
    </ul>
  );
}

export interface PersonRowProps {
  /** The name; also the accessible name of the row's button unless `selectLabel` is given. */
  title: string;
  subtitle?: ReactNode;
  avatar?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
  selectLabel?: string;
  /** Buttons at the end of the row, for example IconButton with `size="compact"`. */
  actions?: ReactNode;
}

/** One person in a PersonList: a button that selects the person, and actions beside it. */
export function PersonRow({
  title,
  subtitle,
  avatar,
  selected = false,
  onSelect,
  selectLabel = title,
  actions,
}: PersonRowProps) {
  return (
    <li
      className={cx(
        'mn:flex mn:items-center mn:gap-4 mn:rounded-lg mn:border mn:border-solid mn:pr-9 mn:hover:bg-hover',
        selected ? 'mn:border-border mn:bg-selected mn:hover:bg-selected' : 'mn:border-transparent',
      )}
    >
      <button
        type="button"
        className={cx(
          bareButton,
          focusRing,
          'mn:flex mn:min-h-63 mn:min-w-0 mn:flex-1 mn:items-center mn:gap-10 mn:rounded-lg mn:px-9 mn:py-11 mn:text-left',
        )}
        aria-label={selectLabel}
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
      >
        {avatar}
        <span className="mn:min-w-0 mn:flex-1">
          <span className="mn:block mn:truncate mn:font-semibold">{title}</span>
          {subtitle && (
            <span className="mn:block mn:truncate mn:text-caption mn:text-muted">{subtitle}</span>
          )}
        </span>
      </button>
      {actions}
    </li>
  );
}
