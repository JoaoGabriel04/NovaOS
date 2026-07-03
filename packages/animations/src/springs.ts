import type { Transition } from 'framer-motion';

/**
 * Motion vocabulary for the whole shell. One source of truth keeps every
 * surface (windows, menus, taskbar) feeling like the same physical system.
 * Values tuned against Fluent's documented durations (fast: 150-250ms UI moves).
 */
export const springs = {
  /** Window open/close, Start Menu — soft but decisive. */
  window: { type: 'spring', stiffness: 480, damping: 40, mass: 1 } satisfies Transition,
  /** Snap previews and drag-release settle. */
  snap: { type: 'spring', stiffness: 600, damping: 45 } satisfies Transition,
  /** Context menus, flyouts, tooltips. */
  flyout: { type: 'spring', stiffness: 700, damping: 46 } satisfies Transition,
  /** Taskbar icon hover/press micro-interactions. */
  micro: { type: 'spring', stiffness: 900, damping: 40 } satisfies Transition,
  /** Elastic overscroll-style interactions. */
  elastic: { type: 'spring', stiffness: 300, damping: 20 } satisfies Transition,
} as const;

export const durations = {
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
} as const;
