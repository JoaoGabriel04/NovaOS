'use client';

import { memo, Suspense } from 'react';
import { motion } from 'framer-motion';
import { Minus, Square, Copy, X } from 'lucide-react';
import type { ResizeEdge } from '@novaos/types';
import { windowVariants } from '@novaos/animations';
import { cn } from '@novaos/utils';
import { useWindowManager } from './store';
import { useWindowInteractions } from './use-window-interactions';
import { resolveAppComponent } from '../desktop/app-loader';

const RESIZE_EDGES: Array<{ edge: ResizeEdge; className: string }> = [
  { edge: 'n', className: 'top-0 left-2 right-2 h-1.5 cursor-ns-resize' },
  { edge: 's', className: 'bottom-0 left-2 right-2 h-1.5 cursor-ns-resize' },
  { edge: 'e', className: 'right-0 top-2 bottom-2 w-1.5 cursor-ew-resize' },
  { edge: 'w', className: 'left-0 top-2 bottom-2 w-1.5 cursor-ew-resize' },
  { edge: 'ne', className: 'top-0 right-0 h-3 w-3 cursor-nesw-resize' },
  { edge: 'nw', className: 'top-0 left-0 h-3 w-3 cursor-nwse-resize' },
  { edge: 'se', className: 'bottom-0 right-0 h-3 w-3 cursor-nwse-resize' },
  { edge: 'sw', className: 'bottom-0 left-0 h-3 w-3 cursor-nesw-resize' },
];

/**
 * A single managed window. Memoized + selector-scoped subscription:
 * during a drag only THIS component re-renders, at most once per frame.
 */
export const Window = memo(function Window({ id }: { id: string }) {
  const win = useWindowManager((s) => s.windows.get(id));
  const { titleBar, resize } = useWindowInteractions(id);

  if (!win) return null;

  const wm = useWindowManager.getState();
  const AppComponent = resolveAppComponent(win.appId);
  const maximized = win.status === 'maximized';

  return (
    <motion.div
      role="dialog"
      aria-label={win.title}
      variants={windowVariants}
      initial="initial"
      animate={win.status === 'minimized' ? 'minimized' : 'animate'}
      exit="exit"
      onPointerDown={() => wm.focus(id)}
      style={{
        position: 'absolute',
        left: win.bounds.x,
        top: win.bounds.y,
        width: win.bounds.width,
        height: win.bounds.height,
        zIndex: win.zIndex,
        pointerEvents: win.status === 'minimized' ? 'none' : 'auto',
        // Composited transforms only — layout stays untouched during animation.
        willChange: 'transform, opacity',
      }}
      className={cn(
        'nova-mica flex flex-col overflow-hidden',
        maximized ? 'rounded-none' : 'rounded-window',
        win.focused
          ? 'shadow-[var(--nova-shadow-window)] ring-1 ring-[var(--nova-surface-stroke)]'
          : 'shadow-[var(--nova-shadow-window-inactive)] ring-1 ring-transparent',
      )}
    >
      {/* Title bar */}
      <div
        className="flex h-8 shrink-0 select-none items-center gap-2 pl-3"
        {...titleBar}
        onDoubleClick={() => wm.toggleMaximize(id)}
      >
        <span
          className={cn(
            'truncate text-xs',
            win.focused
              ? 'text-[var(--nova-text-primary)]'
              : 'text-[var(--nova-text-secondary)]',
          )}
        >
          {win.title}
        </span>

        <div className="ml-auto flex h-full" onPointerDown={(e) => e.stopPropagation()}>
          <CaptionButton label="Minimize" onClick={() => wm.minimize(id)}>
            <Minus size={13} />
          </CaptionButton>
          {win.constraints.maximizable && (
            <CaptionButton
              label={maximized ? 'Restore' : 'Maximize'}
              onClick={() => wm.toggleMaximize(id)}
            >
              {maximized ? <Copy size={11} className="-scale-x-100" /> : <Square size={11} />}
            </CaptionButton>
          )}
          <CaptionButton label="Close" close onClick={() => wm.close(id)}>
            <X size={14} />
          </CaptionButton>
        </div>
      </div>

      {/* App content — lazy-loaded per app id, code-split automatically. */}
      <div className="relative min-h-0 flex-1">
        <Suspense fallback={<WindowSkeleton />}>
          <AppComponent windowId={id} payload={win.payload} />
        </Suspense>
      </div>

      {/* Resize handles */}
      {win.constraints.resizable &&
        !maximized &&
        RESIZE_EDGES.map(({ edge, className }) => (
          <div
            key={edge}
            className={cn('absolute z-10', className)}
            onPointerDown={resize.start(edge)}
            onPointerMove={resize.onPointerMove}
            onPointerUp={resize.onPointerUp}
          />
        ))}
    </motion.div>
  );
});

function CaptionButton({
  children,
  label,
  close,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  close?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex h-full w-11 items-center justify-center text-[var(--nova-text-secondary)]',
        'transition-colors duration-100',
        close
          ? 'hover:bg-[#C42B1C] hover:text-white active:bg-[#C42B1C]/80'
          : 'hover:bg-[var(--nova-control-hover)] hover:text-[var(--nova-text-primary)]',
      )}
    >
      {children}
    </button>
  );
}

function WindowSkeleton() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--nova-accent)] border-t-transparent" />
    </div>
  );
}
