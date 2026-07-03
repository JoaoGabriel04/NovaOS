import type { SnapRegion, WindowBounds } from '@novaos/types';

const TASKBAR = 48;

/** Maps a Snap Layouts region to concrete pixel bounds for the current viewport. */
export function resolveSnapBounds(
  region: Exclude<SnapRegion, 'maximized'>,
  vp: { width: number; height: number },
): WindowBounds {
  const W = vp.width;
  const H = vp.height - TASKBAR;
  const half = { w: W / 2, h: H / 2 };
  const third = W / 3;

  switch (region) {
    case 'left-half':
      return { x: 0, y: 0, width: half.w, height: H };
    case 'right-half':
      return { x: half.w, y: 0, width: half.w, height: H };
    case 'top-half':
      return { x: 0, y: 0, width: W, height: half.h };
    case 'bottom-half':
      return { x: 0, y: half.h, width: W, height: half.h };
    case 'top-left':
      return { x: 0, y: 0, width: half.w, height: half.h };
    case 'top-right':
      return { x: half.w, y: 0, width: half.w, height: half.h };
    case 'bottom-left':
      return { x: 0, y: half.h, width: half.w, height: half.h };
    case 'bottom-right':
      return { x: half.w, y: half.h, width: half.w, height: half.h };
    case 'left-third':
      return { x: 0, y: 0, width: third, height: H };
    case 'center-third':
      return { x: third, y: 0, width: third, height: H };
    case 'right-third':
      return { x: third * 2, y: 0, width: third, height: H };
  }
}

const EDGE = 24;
const CORNER = 140;

/**
 * Snap Assist hit-testing: given the pointer position during a drag,
 * decides which snap preview (if any) should light up.
 */
export function detectSnapRegion(
  px: number,
  py: number,
  vp: { width: number; height: number },
): SnapRegion | null {
  const nearLeft = px <= EDGE;
  const nearRight = px >= vp.width - EDGE;
  const nearTop = py <= EDGE;

  if (nearTop && px <= CORNER) return 'top-left';
  if (nearTop && px >= vp.width - CORNER) return 'top-right';
  if (nearLeft && py <= CORNER) return 'top-left';
  if (nearRight && py <= CORNER) return 'top-right';
  if (nearLeft && py >= vp.height - CORNER - TASKBAR) return 'bottom-left';
  if (nearRight && py >= vp.height - CORNER - TASKBAR) return 'bottom-right';
  if (nearLeft) return 'left-half';
  if (nearRight) return 'right-half';
  if (nearTop) return 'maximized';
  return null;
}
