import { app, BrowserWindow, ipcMain } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import http from 'node:http';

/**
 * Electron shell for NovaOS.
 *
 * Dev:  expects `pnpm dev:web` (Next on :3000, Nest on :7000) — or spawns
 *       them itself if they aren't up yet — then opens a frameless window.
 * Prod: serves the exported Next build and the compiled Nest server bundle.
 *
 * Security posture: contextIsolation ON, nodeIntegration OFF, all native
 * capability flows exclusively through the typed preload bridge.
 */

const DEV = process.env.NOVA_DEV === '1';
const CLIENT_URL = 'http://localhost:3000';
const SERVER_HEALTH = 'http://localhost:7000/api/users';

let mainWindow: BrowserWindow | null = null;
const children: ChildProcess[] = [];

function ping(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1200, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitFor(url: string, timeoutMs = 60_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await ping(url)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function spawnWorkspace(filter: string) {
  const child = spawn('pnpm', ['--filter', filter, 'dev'], {
    cwd: path.resolve(__dirname, '../../..'),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  children.push(child);
}

async function ensureServices() {
  const [clientUp, serverUp] = await Promise.all([ping(CLIENT_URL), ping(SERVER_HEALTH)]);
  if (!serverUp) spawnWorkspace('@novaos/server');
  if (!clientUp) spawnWorkspace('@novaos/client');
  await Promise.all([waitFor(CLIENT_URL), waitFor(SERVER_HEALTH)]);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    frame: false,
    backgroundColor: '#05070f',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());
  void mainWindow.loadURL(CLIENT_URL);
  mainWindow.on('closed', () => (mainWindow = null));
}

// ---- IPC: renderer -> shell ----
ipcMain.on('nova:window:minimize', () => mainWindow?.minimize());
ipcMain.on('nova:window:maximize', () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('nova:window:close', () => mainWindow?.close());
ipcMain.on('nova:power:shutdown', () => app.quit());
ipcMain.on('nova:power:restart', () => {
  app.relaunch();
  app.quit();
});

app.whenReady().then(async () => {
  if (DEV) await ensureServices();
  createWindow();
});

app.on('window-all-closed', () => {
  children.forEach((c) => c.kill());
  if (process.platform !== 'darwin') app.quit();
});
