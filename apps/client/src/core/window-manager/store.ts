import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { SnapRegion, WindowBounds, WindowId, WindowState, VirtualDesktop } from '@novaos/types';
import { APP_REGISTRY } from '@novaos/shared';
import { nanoId, clamp } from '@novaos/utils';
import { resolveSnapBounds } from './snap';

/**
 * Window Manager — single source of truth for every window on screen.
 *
 * Design decisions:
 * - Windows live in a Map keyed by id; `order` is a separate array holding
 *   z-order (last = topmost). Focus, Alt+Tab and taskbar all derive from it,
 *   so there is exactly one place where stacking is decided.
 * - Drag/resize write straight into the store; components subscribe to their
 *   own window slice only (via selector), so a 60fps drag re-renders exactly
 *   one window, never the whole desktop.
 * - Minimize/maximize keep `restoreBounds` so "restore" is always lossless.
 */

interface WmState {
  windows: Map<WindowId, WindowState>;
  /** z-order: last item is on top. */
  order: WindowId[];
  desktops: VirtualDesktop[];
  activeDesktopId: string;
  /** Alt+Tab overlay state. */
  switcherOpen: boolean;
  /** Live snap preview shown while dragging near screen edges. */
  snapPreview: SnapRegion | null;

  // ---- queries ----
  focusedId: () => WindowId | null;

  // ---- lifecycle ----
  open: (appId: string, payload?: Record<string, unknown>) => WindowId | null;
  close: (id: WindowId) => void;
  focus: (id: WindowId) => void;

  // ---- state transitions ----
  minimize: (id: WindowId) => void;
  maximize: (id: WindowId) => void;
  restore: (id: WindowId) => void;
  toggleMaximize: (id: WindowId) => void;
  snapTo: (id: WindowId, region: SnapRegion) => void;
  setSnapPreview: (region: SnapRegion | null) => void;

  // ---- geometry (called by drag/resize at frame rate) ----
  setBounds: (id: WindowId, bounds: Partial<WindowBounds>) => void;
  setTitle: (id: WindowId, title: string) => void;

  // ---- Alt+Tab ----
  openSwitcher: () => void;
  closeSwitcher: (commitId?: WindowId) => void;
  cycle: (direction: 1 | -1) => WindowId | null;

  // ---- virtual desktops ----
  addDesktop: () => void;
  switchDesktop: (desktopId: string) => void;
  moveToDesktop: (id: WindowId, desktopId: string) => void;
}

const CASCADE_STEP = 32;

function viewport() {
  if (typeof window === 'undefined') return { width: 1280, height: 800 };
  return { width: window.innerWidth, height: window.innerHeight };
}

export const useWindowManager = create<WmState>()(
  subscribeWithSelector((set, get) => ({
    windows: new Map(),
    order: [],
    desktops: [{ id: 'desktop-1', name: 'Desktop 1', wallpaperId: null, createdAt: Date.now() }],
    activeDesktopId: 'desktop-1',
    switcherOpen: false,
    snapPreview: null,

    focusedId: () => {
      const { order, windows, activeDesktopId } = get();
      for (let i = order.length - 1; i >= 0; i--) {
        const w = windows.get(order[i]!);
        if (w && w.status !== 'minimized' && w.desktopId === activeDesktopId) return w.id;
      }
      return null;
    },

    open: (appId, payload) => {
      const def = APP_REGISTRY[appId];
      if (!def) return null;

      const { windows, order, activeDesktopId } = get();

      // Singleton apps: focus the existing instance instead of duplicating.
      if (def.singleton) {
        const existing = [...windows.values()].find((w) => w.appId === appId);
        if (existing) {
          get().restore(existing.id);
          get().focus(existing.id);
          return existing.id;
        }
      }

      const vp = viewport();
      const openCount = order.length % 8;
      const width = Math.min(def.defaultSize.width, vp.width - 64);
      const height = Math.min(def.defaultSize.height, vp.height - 112);

      const win: WindowState = {
        id: nanoId('win-'),
        appId,
        title: def.name,
        icon: def.icon,
        bounds: {
          x: clamp((vp.width - width) / 2 + openCount * CASCADE_STEP, 8, vp.width - width - 8),
          y: clamp((vp.height - height) / 2 - 24 + openCount * CASCADE_STEP, 8, vp.height - height - 56),
          width,
          height,
        },
        restoreBounds: null,
        status: 'normal',
        snap: null,
        zIndex: 0,
        focused: true,
        desktopId: activeDesktopId,
        constraints: {
          minWidth: def.minSize.width,
          minHeight: def.minSize.height,
          resizable: def.resizable,
          maximizable: def.resizable,
          minimizable: true,
        },
        payload,
        createdAt: Date.now(),
      };

      const next = new Map(windows);
      next.set(win.id, win);
      set({ windows: next, order: [...order, win.id] });
      get().focus(win.id);
      return win.id;
    },

    close: (id) => {
      const { windows, order } = get();
      if (!windows.has(id)) return;
      const next = new Map(windows);
      next.delete(id);
      set({ windows: next, order: order.filter((o) => o !== id) });
      const top = get().focusedId();
      if (top) get().focus(top);
    },

    focus: (id) => {
      const { windows, order } = get();
      const target = windows.get(id);
      if (!target) return;
      const next = new Map(windows);
      const newOrder = [...order.filter((o) => o !== id), id];
      newOrder.forEach((wid, i) => {
        const w = next.get(wid)!;
        next.set(wid, { ...w, zIndex: 100 + i, focused: wid === id });
      });
      set({ windows: next, order: newOrder });
    },

    minimize: (id) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w || !w.constraints.minimizable) return;
      const next = new Map(windows);
      next.set(id, { ...w, status: 'minimized', focused: false });
      set({ windows: next });
      const top = get().focusedId();
      if (top) get().focus(top);
    },

    maximize: (id) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w || !w.constraints.maximizable) return;
      const vp = viewport();
      const next = new Map(windows);
      next.set(id, {
        ...w,
        restoreBounds: w.status === 'normal' ? w.bounds : w.restoreBounds,
        bounds: { x: 0, y: 0, width: vp.width, height: vp.height - 48 },
        status: 'maximized',
        snap: 'maximized',
      });
      set({ windows: next });
    },

    restore: (id) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w) return;
      const next = new Map(windows);
      next.set(id, {
        ...w,
        status: 'normal',
        snap: null,
        bounds: w.restoreBounds ?? w.bounds,
        restoreBounds: null,
      });
      set({ windows: next });
      get().focus(id);
    },

    toggleMaximize: (id) => {
      const w = get().windows.get(id);
      if (!w) return;
      if (w.status === 'maximized') get().restore(id);
      else get().maximize(id);
    },

    snapTo: (id, region) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w) return;
      if (region === 'maximized') return get().maximize(id);
      const bounds = resolveSnapBounds(region, viewport());
      const next = new Map(windows);
      next.set(id, {
        ...w,
        restoreBounds: w.snap === null ? w.bounds : w.restoreBounds,
        bounds,
        snap: region,
        status: 'normal',
      });
      set({ windows: next, snapPreview: null });
    },

    setSnapPreview: (region) => {
      if (get().snapPreview !== region) set({ snapPreview: region });
    },

    setBounds: (id, partial) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w) return;
      const next = new Map(windows);
      next.set(id, {
        ...w,
        bounds: { ...w.bounds, ...partial },
        // Dragging a snapped/maximized window releases the snap.
        snap: partial.x !== undefined || partial.y !== undefined ? null : w.snap,
      });
      set({ windows: next });
    },

    setTitle: (id, title) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w || w.title === title) return;
      const next = new Map(windows);
      next.set(id, { ...w, title });
      set({ windows: next });
    },

    openSwitcher: () => set({ switcherOpen: true }),
    closeSwitcher: (commitId) => {
      set({ switcherOpen: false });
      if (commitId) {
        get().restore(commitId);
        get().focus(commitId);
      }
    },

    cycle: (direction) => {
      const { order, windows, activeDesktopId } = get();
      const visible = order.filter((id) => windows.get(id)?.desktopId === activeDesktopId);
      if (visible.length < 2) return visible[0] ?? null;
      // Alt+Tab semantics: most-recent-first list, cycling from the top.
      const mru = [...visible].reverse();
      const idx = (1 * direction + mru.length) % mru.length;
      return mru[idx] ?? null;
    },

    addDesktop: () => {
      const { desktops } = get();
      const d: VirtualDesktop = {
        id: nanoId('desktop-'),
        name: `Desktop ${desktops.length + 1}`,
        wallpaperId: null,
        createdAt: Date.now(),
      };
      set({ desktops: [...desktops, d] });
    },

    switchDesktop: (desktopId) => set({ activeDesktopId: desktopId }),

    moveToDesktop: (id, desktopId) => {
      const { windows } = get();
      const w = windows.get(id);
      if (!w) return;
      const next = new Map(windows);
      next.set(id, { ...w, desktopId });
      set({ windows: next });
    },
  })),
);
