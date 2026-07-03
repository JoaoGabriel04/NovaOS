'use client';

import { AnimatePresence, motion } from 'framer-motion';
import type { SnapRegion } from '@novaos/types';
import { useWindowManager } from './store';
import { resolveSnapBounds } from './snap';
import { Window } from './Window';

/**
 * Renders every window of the active virtual desktop plus the live
 * snap preview overlay. AnimatePresence drives open/close animations.
 */
export function WindowLayer() {
  const order = useWindowManager((s) => s.order);
  const activeDesktopId = useWindowManager((s) => s.activeDesktopId);
  const windows = useWindowManager((s) => s.windows);
  const snapPreview = useWindowManager((s) => s.snapPreview);

  const visible = order.filter((id) => windows.get(id)?.desktopId === activeDesktopId);

  return (
    <div className="absolute inset-0 bottom-12" aria-live="polite">
      <SnapPreviewOverlay region={snapPreview} />
      <AnimatePresence>
        {visible.map((id) => (
          <Window key={id} id={id} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function SnapPreviewOverlay({ region }: { region: SnapRegion | null }) {
  if (typeof window === 'undefined') return null;
  const bounds =
    region && region !== 'maximized'
      ? resolveSnapBounds(region, { width: innerWidth, height: innerHeight })
      : region === 'maximized'
        ? { x: 0, y: 0, width: innerWidth, height: innerHeight - 48 }
        : null;

  return (
    <AnimatePresence>
      {bounds && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height }}
          className="pointer-events-none absolute z-[9999] rounded-window border border-[var(--nova-accent)]/60 bg-[var(--nova-accent)]/10 backdrop-blur-sm"
        />
      )}
    </AnimatePresence>
  );
}
