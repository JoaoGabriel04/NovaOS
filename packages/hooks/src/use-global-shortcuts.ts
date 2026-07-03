import { useEffect } from 'react';

export interface ShortcutBinding {
  /** e.g. "Meta+e", "Alt+Tab", "Control+Shift+Escape", "F2", "Delete" */
  combo: string;
  handler: (e: KeyboardEvent) => void;
  /** Skip when focus is inside inputs/textareas/contentEditable. */
  ignoreInInputs?: boolean;
}

function matches(e: KeyboardEvent, combo: string): boolean {
  const parts = combo.toLowerCase().split('+');
  const key = parts[parts.length - 1]!;
  const need = new Set(parts.slice(0, -1));
  if (need.has('control') !== e.ctrlKey) return false;
  if (need.has('shift') !== e.shiftKey) return false;
  if (need.has('alt') !== e.altKey) return false;
  if (need.has('meta') !== e.metaKey) return false;
  return e.key.toLowerCase() === key;
}

function inEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
}

/** Registers OS-level shortcuts (Win+E, Alt+Tab, Ctrl+Shift+Esc...). */
export function useGlobalShortcuts(bindings: ShortcutBinding[]) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      for (const b of bindings) {
        if ((b.ignoreInInputs ?? true) && inEditable(e.target)) continue;
        if (matches(e, b.combo)) {
          e.preventDefault();
          b.handler(e);
          return;
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bindings]);
}
