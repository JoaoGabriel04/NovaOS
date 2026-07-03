'use client';

import { useMemo } from 'react';
import { useGlobalShortcuts } from '@novaos/hooks';
import { useWindowManager } from '../window-manager/store';
import { WindowLayer } from '../window-manager/WindowLayer';

/**
 * Desktop rendering engine — layer stack (bottom → top):
 *   1. Wallpaper (fixed, GPU-composited)
 *   2. Desktop icon grid + selection rectangle   (next phase)
 *   3. WindowLayer (managed windows + snap preview)
 *   4. Shell chrome: Taskbar, Start Menu, flyouts (next phase)
 *   5. Overlays: Alt+Tab switcher, toasts         (next phase)
 * Each layer is an independent subtree so re-renders never cross layers.
 */
export function Desktop() {
  const shortcuts = useMemo(
    () => [
      {
        combo: 'Meta+e',
        handler: () => useWindowManager.getState().open('explorer'),
      },
      {
        combo: 'Meta+d',
        handler: () => {
          const wm = useWindowManager.getState();
          wm.order.forEach((id) => wm.minimize(id));
        },
      },
      {
        combo: 'Control+Shift+Escape',
        handler: () => useWindowManager.getState().open('taskmanager'),
      },
    ],
    [],
  );
  useGlobalShortcuts(shortcuts);

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Layer 1 — wallpaper (swapped live by the Settings app) */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_120%_at_20%_10%,#1d3a5f_0%,#0b1020_55%,#05070f_100%)]"
      />

      {/* Layer 3 — windows */}
      <WindowLayer />

      {/* Layers 2, 4, 5 arrive in the Desktop/Taskbar/Start Menu phases. */}
    </div>
  );
}
