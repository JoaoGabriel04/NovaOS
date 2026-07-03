import type { Variants } from 'framer-motion';
import { springs } from './springs';

/** Window mount/unmount — scale up from 0.96 like Win11 app launch. */
export const windowVariants: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 12 },
  animate: { opacity: 1, scale: 1, y: 0, transition: springs.window },
  exit: { opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.14 } },
  minimized: { opacity: 0, scale: 0.85, y: 120, transition: { duration: 0.18 } },
};

/** Start Menu slides up from the taskbar. */
export const startMenuVariants: Variants = {
  initial: { opacity: 0, y: 24, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: springs.window },
  exit: { opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.12 } },
};

/** Context menus scale from their anchor corner. */
export const contextMenuVariants: Variants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: springs.flyout },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.1 } },
};

/** Toast notifications slide in from the right edge. */
export const toastVariants: Variants = {
  initial: { opacity: 0, x: 64 },
  animate: { opacity: 1, x: 0, transition: springs.window },
  exit: { opacity: 0, x: 96, transition: { duration: 0.16 } },
};
