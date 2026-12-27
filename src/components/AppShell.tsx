import type { ComponentPropsWithRef, ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

export interface AppShellProps {
  /** Usually a TopBar. */
  header: ReactNode;
  /** Usually a NavRail. Without it, the content takes the whole width. */
  navigation?: ReactNode;
  children: ReactNode;
}

/**
 * The frame of an application: a bar at the top, navigation at the side (at the bottom on phones),
 * and the content, which alone scrolls. It fills the viewport.
 */
export function AppShell({ header, navigation, children }: AppShellProps) {
  return (
    <div className={cx('mn-root mn-shell', !navigation && 'mn-shell-plain')}>
      {header}
      {navigation}
      <main className="mn-shell-main">{children}</main>
    </div>
  );
}

/** The bar at the top: the brand at the start, the children at the end. */
export function TopBar({ brand, children }: { brand: ReactNode; children?: ReactNode }) {
  return (
    <header className="mn-shell-header">
      <div className="mn:flex mn:min-w-0">{brand}</div>
      <span className="mn:min-w-0 mn:flex-1" />
      {children}
    </header>
  );
}

/** Navigation between the pages. `footer` is shown under the items on wide screens only. */
export function NavRail({
  label,
  children,
  footer,
}: {
  label: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <nav className="mn-shell-nav" aria-label={label}>
      {children}
      {footer && <div className="mn-shell-nav-footer">{footer}</div>}
    </nav>
  );
}

export interface NavItemProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'style' | 'children'
> {
  icon: ReactNode;
  label: string;
  current?: boolean;
  /** A small count, for example of unseen items; give `aria-label` to name it. */
  badge?: ReactNode;
  /** Starts the group at the end of the rail. */
  end?: boolean;
  /** A dot for something going on now, such as a huddle; give `aria-label` to name it. */
  live?: boolean;
}

export function NavItem({ icon, label, current, badge, end, live, ...props }: NavItemProps) {
  return (
    <button
      type="button"
      className={cx(bareButton, focusRing, 'mn-nav-item', end && 'mn-nav-item-end')}
      aria-current={current ? 'page' : undefined}
      {...props}
    >
      {icon}
      {label}
      {live && <span className="mn-nav-live" aria-hidden="true" />}
      {badge !== undefined && badge !== null && badge !== false && (
        <span className="mn-nav-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  );
}
