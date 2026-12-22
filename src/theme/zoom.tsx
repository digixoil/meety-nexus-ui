import type { ReactNode } from 'react';

/**
 * Makes everything inside larger or smaller: text, buttons, icons and spaces, as the display size of a
 * phone. While it zooms, it fills the window and scrolls by itself, and an AppShell inside fills it,
 * so that sizes based on the window still fit. At 1 it leaves the layout as it is. Keep it mounted
 * when the zoom changes: changing it does not remount the children.
 */
export function ZoomScope({ zoom, children }: { zoom: number; children: ReactNode }) {
  const on = zoom !== 1;
  return (
    <div className={on ? 'mn-zoom' : 'mn-zoom-off'} style={on ? { zoom } : undefined}>
      {children}
    </div>
  );
}
