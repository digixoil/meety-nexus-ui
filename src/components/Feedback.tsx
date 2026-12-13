import type { ReactNode } from 'react';

/**
 * A problem to read at once. The element stays while empty, so that screen readers announce a new
 * message; it takes no room then.
 */
export function ErrorMessage({ children }: { children?: ReactNode }) {
  return (
    <p role="alert" className="mn:m-0 mn:text-danger mn:empty:hidden">
      {children}
    </p>
  );
}

/** Nothing to show yet, and what to do about it. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="mn:m-0 mn:px-8 mn:py-24 mn:text-center mn:text-muted">{children}</p>;
}

/** A small note with an optional decorative icon. */
export function Hint({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <p className="mn:m-0 mn:mt-13 mn:flex mn:gap-7 mn:text-xs mn:leading-[1.6] mn:text-muted mn:[&_svg]:mt-2 mn:[&_svg]:size-14 mn:[&_svg]:shrink-0">
      {icon}
      <span>{children}</span>
    </p>
  );
}

/**
 * A notice above a page. `danger` for a problem that lasts, such as a lost connection; `info` for
 * something to do. Actions can be given as children beside the text.
 */
export function Banner({
  tone = 'danger',
  label,
  children,
}: {
  tone?: 'danger' | 'info';
  /** Makes it a named group, for a banner with its own actions. */
  label?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      className={
        tone === 'danger'
          ? 'mn:flex mn:flex-wrap mn:items-center mn:gap-10 mn:rounded-sm mn:bg-danger-soft mn:px-12 mn:py-10 mn:text-sm mn:text-danger mn:[&>p]:m-0 mn:[&>p]:flex-1'
          : 'mn:flex mn:flex-wrap mn:items-center mn:gap-10 mn:rounded-sm mn:bg-selected mn:px-12 mn:py-10 mn:text-sm mn:text-text mn:[&>p]:m-0 mn:[&>p]:flex-1'
      }
    >
      {children}
    </div>
  );
}
