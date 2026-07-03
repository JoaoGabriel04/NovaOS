'use client';

import { Desktop } from '@/core/desktop/Desktop';

/**
 * Boot router (expanded in the OOBE/Auth phase):
 *   oobe not completed  -> /oobe wizard
 *   no active session   -> lock screen -> login
 *   authenticated       -> <Desktop />
 * For now it boots straight into the desktop so the window manager
 * can be exercised end-to-end.
 */
export default function BootPage() {
  return <Desktop />;
}
