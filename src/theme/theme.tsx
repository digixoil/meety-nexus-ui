import { useSyncExternalStore, type ReactNode } from 'react';

export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];

const darkQuery = '(prefers-color-scheme: dark)';

function systemIsDark() {
  return typeof matchMedia === 'function' && matchMedia(darkQuery).matches;
}

function onSystemChange(listener: () => void) {
  if (typeof matchMedia !== 'function') {
    return () => undefined;
  }
  const query = matchMedia(darkQuery);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

/** `light` or `dark`: the theme that applies, following the system while `system` is chosen. */
export function useShownTheme(theme: Theme): 'light' | 'dark' {
  const dark = useSyncExternalStore(onSystemChange, systemIsDark, () => false);
  return theme === 'system' ? (dark ? 'dark' : 'light') : theme;
}

/**
 * Applies a theme to its children. To theme the whole page, including scroll bars and parts outside
 * React, set `data-mn-theme` on the html element instead. Choosing and keeping the theme is up to the
 * application.
 */
export function ThemeScope({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <div className="mn-root" data-mn-theme={theme}>
      {children}
    </div>
  );
}
