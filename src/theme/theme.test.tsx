import { render, renderHook, screen } from '@testing-library/react';
import { act, useState } from 'react';
import { ThemeScope, useShownTheme, ZoomScope } from '../index.ts';

function fakeSystem(dark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    get matches() {
      return dark;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    change(next: boolean) {
      dark = next;
      listeners.forEach((listener) => listener());
    },
    listeners,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('theme', () => {
  it('follows the system while it is chosen, also when it changes', () => {
    const system = fakeSystem(false);
    const { result, unmount } = renderHook(() => useShownTheme('system'));
    expect(result.current).toBe('light');
    act(() => system.change(true));
    expect(result.current).toBe('dark');
    unmount();
    expect(system.listeners.size).toBe(0);
  });

  it('keeps a chosen theme whatever the system says', () => {
    fakeSystem(true);
    expect(renderHook(() => useShownTheme('light')).result.current).toBe('light');
  });

  it('works without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(renderHook(() => useShownTheme('system')).result.current).toBe('light');
  });

  it('themes its children only, and does not touch the document', () => {
    render(
      <ThemeScope theme="dark">
        <p>Inside</p>
      </ThemeScope>,
    );
    expect(screen.getByText('Inside').parentElement).toHaveAttribute('data-mn-theme', 'dark');
    expect(document.documentElement).not.toHaveAttribute('data-mn-theme');
    expect(document.documentElement).not.toHaveAttribute('style');
  });
});

describe('ZoomScope', () => {
  it('zooms and fills the window only when it is not 1, without remounting what is inside', () => {
    let mounts = 0;
    function Inside() {
      useState(() => mounts++);
      return <p>Inside</p>;
    }
    const { rerender } = render(
      <ZoomScope zoom={1}>
        <Inside />
      </ZoomScope>,
    );
    const scope = screen.getByText('Inside').parentElement;
    expect(scope).toHaveClass('mn-zoom-off');
    expect(scope?.style.zoom).toBe('');

    rerender(
      <ZoomScope zoom={1.3}>
        <Inside />
      </ZoomScope>,
    );
    expect(screen.getByText('Inside').parentElement).toHaveClass('mn-zoom');
    expect(screen.getByText('Inside').parentElement?.style.zoom).toBe('1.3');
    expect(mounts).toBe(1);
  });
});
