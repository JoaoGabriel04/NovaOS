/** Contract between Electron main process and the renderer (exposed via preload). */
export interface NovaBridge {
  platform: NodeJS.Platform;
  appVersion: string;
  window: {
    minimize(): void;
    maximize(): void;
    close(): void;
    isFullScreen(): Promise<boolean>;
  };
  power: {
    /** Simulated power actions also close/relaunch the Electron shell. */
    shutdown(): void;
    restart(): void;
  };
}

export const IPC_CHANNELS = {
  WINDOW_MINIMIZE: 'nova:window:minimize',
  WINDOW_MAXIMIZE: 'nova:window:maximize',
  WINDOW_CLOSE: 'nova:window:close',
  POWER_SHUTDOWN: 'nova:power:shutdown',
  POWER_RESTART: 'nova:power:restart',
} as const;
