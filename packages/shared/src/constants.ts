export const PORTS = {
  CLIENT: 3000,
  SERVER: 7000,
} as const;

export const API_BASE_URL = `http://localhost:${PORTS.SERVER}/api`;
export const WS_URL = `http://localhost:${PORTS.SERVER}`;

export const TASKBAR_HEIGHT = 48;

/** Accent palette offered during OOBE and in Settings > Personalization. */
export const ACCENT_COLORS = [
  { name: 'Nova Blue', value: '#4CC2FF' },
  { name: 'Violet', value: '#8A7CFF' },
  { name: 'Emerald', value: '#2ECC8F' },
  { name: 'Amber', value: '#F5A623' },
  { name: 'Coral', value: '#FF6F61' },
  { name: 'Rose', value: '#F472B6' },
  { name: 'Slate', value: '#94A3B8' },
] as const;
