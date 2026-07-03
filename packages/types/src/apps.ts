/** Application registry: how NovaOS knows which apps exist and how to open them. */

export interface AppDefinition {
  id: string;
  name: string;
  /** Lucide icon name or path to an original SVG asset. */
  icon: string;
  /** Default window size on first launch. */
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  singleton: boolean;
  resizable: boolean;
  /** Categories used by Start Menu and global search. */
  keywords: string[];
  category: 'system' | 'productivity' | 'media' | 'utilities' | 'accessories';
}

export interface PinnedApp {
  appId: string;
  surface: 'taskbar' | 'start';
  position: number;
}
