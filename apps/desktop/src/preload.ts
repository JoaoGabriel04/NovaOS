import { contextBridge, ipcRenderer } from 'electron';

/**
 * Typed bridge — the ONLY surface the renderer can reach.
 * Matches the NovaBridge interface in @novaos/types.
 */
contextBridge.exposeInMainWorld('nova', {
  platform: process.platform,
  appVersion: process.env.npm_package_version ?? '0.1.0',
  window: {
    minimize: () => ipcRenderer.send('nova:window:minimize'),
    maximize: () => ipcRenderer.send('nova:window:maximize'),
    close: () => ipcRenderer.send('nova:window:close'),
    isFullScreen: () => ipcRenderer.invoke('nova:window:is-fullscreen'),
  },
  power: {
    shutdown: () => ipcRenderer.send('nova:power:shutdown'),
    restart: () => ipcRenderer.send('nova:power:restart'),
  },
});
