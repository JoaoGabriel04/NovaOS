/**
 * Window Manager domain types.
 * Every application in NovaOS runs inside a managed window described here.
 */

export type WindowId = string;

export type WindowStatus = 'normal' | 'minimized' | 'maximized';

/** Snap regions mirror the Windows 11 Snap Layouts grid. */
export type SnapRegion =
  | 'left-half'
  | 'right-half'
  | 'top-half'
  | 'bottom-half'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'left-third'
  | 'center-third'
  | 'right-third'
  | 'maximized';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowConstraints {
  minWidth: number;
  minHeight: number;
  maxWidth?: number;
  maxHeight?: number;
  resizable: boolean;
  maximizable: boolean;
  minimizable: boolean;
}

export interface WindowState {
  id: WindowId;
  /** Registered app id, e.g. "notepad", "explorer", "settings". */
  appId: string;
  title: string;
  icon: string;
  bounds: WindowBounds;
  /** Bounds to restore to after un-maximizing / un-snapping. */
  restoreBounds: WindowBounds | null;
  status: WindowStatus;
  snap: SnapRegion | null;
  zIndex: number;
  focused: boolean;
  /** Virtual desktop this window lives on. */
  desktopId: string;
  constraints: WindowConstraints;
  /** Arbitrary per-instance payload, e.g. file path opened in Notepad. */
  payload?: Record<string, unknown>;
  createdAt: number;
}

export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface VirtualDesktop {
  id: string;
  name: string;
  wallpaperId: string | null;
  createdAt: number;
}
