'use client';

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface AppProps {
  windowId: string;
  payload?: Record<string, unknown>;
}

type AppModule = LazyExoticComponent<ComponentType<AppProps>>;

const cache = new Map<string, AppModule>();

/**
 * Lazy app loader: each app id maps to a dynamic import, so every app
 * becomes its own code-split chunk that only loads on first launch.
 * New apps are registered here + in @novaos/shared APP_REGISTRY.
 */
const LOADERS: Record<string, () => Promise<{ default: ComponentType<AppProps> }>> = {
  // Implemented module-by-module in the next phases:
  // explorer: () => import('@/apps/explorer'),
  // settings: () => import('@/apps/settings'),
  // notepad: () => import('@/apps/notepad'),
  // calculator: () => import('@/apps/calculator'),
  // terminal: () => import('@/apps/terminal'),
};

function Placeholder({ appId }: { appId: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--nova-text-secondary)]">
      <p className="text-sm">App module “{appId}” not implemented yet.</p>
      <p className="text-xs opacity-70">Register it in app-loader.tsx</p>
    </div>
  );
}

export function resolveAppComponent(appId: string): ComponentType<AppProps> {
  const loader = LOADERS[appId];
  if (!loader) {
    return function Missing(props: AppProps) {
      return <Placeholder appId={appId} {...props} />;
    };
  }
  if (!cache.has(appId)) cache.set(appId, lazy(loader));
  return cache.get(appId)!;
}
