'use client';

import { useCallback, useRef } from 'react';
import type { ResizeEdge, WindowId } from '@novaos/types';
import { clamp } from '@novaos/utils';
import { useWindowManager } from './store';
import { detectSnapRegion } from './snap';

/**
 * Pointer-driven drag & resize.
 *
 * Why raw pointer events instead of a drag library:
 * window dragging must (1) hit-test snap regions against the *pointer*,
 * (2) release maximized windows into a proportional grab point, and
 * (3) write bounds at frame rate without re-mounting. Pointer capture
 * gives us all three with zero dependencies and no ghost images.
 */
export function useWindowInteractions(id: WindowId) {
  const dragOrigin = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const resizeOrigin = useRef<{
    px: number;
    py: number;
    x: number;
    y: number;
    w: number;
    h: number;
    edge: ResizeEdge;
  } | null>(null);
  const raf = useRef(0);

  const onTitleBarPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const wm = useWindowManager.getState();
      let win = wm.windows.get(id);
      if (!win) return;
      wm.focus(id);

      // Dragging a maximized/snapped window "tears" it off, keeping the
      // pointer at a proportional position on the restored title bar.
      if (win.status === 'maximized' || win.snap) {
        const restored = win.restoreBounds ?? win.bounds;
        const ratio = e.clientX / window.innerWidth;
        wm.restore(id);
        wm.setBounds(id, {
          x: e.clientX - restored.width * ratio,
          y: e.clientY - 16,
          width: restored.width,
          height: restored.height,
        });
        win = useWindowManager.getState().windows.get(id)!;
      }

      dragOrigin.current = { px: e.clientX, py: e.clientY, x: win.bounds.x, y: win.bounds.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [id],
  );

  const onTitleBarPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const origin = dragOrigin.current;
      if (!origin) return;
      cancelAnimationFrame(raf.current);
      const { clientX, clientY } = e;
      raf.current = requestAnimationFrame(() => {
        const wm = useWindowManager.getState();
        wm.setBounds(id, {
          x: origin.x + (clientX - origin.px),
          y: Math.max(0, origin.y + (clientY - origin.py)),
        });
        wm.setSnapPreview(
          detectSnapRegion(clientX, clientY, { width: innerWidth, height: innerHeight }),
        );
      });
    },
    [id],
  );

  const onTitleBarPointerUp = useCallback(() => {
    if (!dragOrigin.current) return;
    dragOrigin.current = null;
    cancelAnimationFrame(raf.current);
    const wm = useWindowManager.getState();
    const preview = wm.snapPreview;
    if (preview) wm.snapTo(id, preview);
    wm.setSnapPreview(null);
  }, [id]);

  const onResizePointerDown = useCallback(
    (edge: ResizeEdge) => (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const win = useWindowManager.getState().windows.get(id);
      if (!win || !win.constraints.resizable || win.status === 'maximized') return;
      useWindowManager.getState().focus(id);
      resizeOrigin.current = {
        px: e.clientX,
        py: e.clientY,
        x: win.bounds.x,
        y: win.bounds.y,
        w: win.bounds.width,
        h: win.bounds.height,
        edge,
      };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      e.stopPropagation();
    },
    [id],
  );

  const onResizePointerMove = useCallback(
    (e: React.PointerEvent) => {
      const o = resizeOrigin.current;
      if (!o) return;
      cancelAnimationFrame(raf.current);
      const { clientX, clientY } = e;
      raf.current = requestAnimationFrame(() => {
        const wm = useWindowManager.getState();
        const win = wm.windows.get(id);
        if (!win) return;
        const { minWidth, minHeight } = win.constraints;
        const dx = clientX - o.px;
        const dy = clientY - o.py;
        let { x, y } = o;
        let w = o.w;
        let h = o.h;

        if (o.edge.includes('e')) w = Math.max(minWidth, o.w + dx);
        if (o.edge.includes('s')) h = Math.max(minHeight, o.h + dy);
        if (o.edge.includes('w')) {
          w = clamp(o.w - dx, minWidth, o.x + o.w);
          x = o.x + o.w - w;
        }
        if (o.edge.includes('n')) {
          h = clamp(o.h - dy, minHeight, o.y + o.h);
          y = o.y + o.h - h;
        }
        wm.setBounds(id, { x, y, width: w, height: h });
      });
    },
    [id],
  );

  const onResizePointerUp = useCallback(() => {
    resizeOrigin.current = null;
    cancelAnimationFrame(raf.current);
  }, []);

  return {
    titleBar: {
      onPointerDown: onTitleBarPointerDown,
      onPointerMove: onTitleBarPointerMove,
      onPointerUp: onTitleBarPointerUp,
    },
    resize: {
      start: onResizePointerDown,
      onPointerMove: onResizePointerMove,
      onPointerUp: onResizePointerUp,
    },
  };
}
