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
