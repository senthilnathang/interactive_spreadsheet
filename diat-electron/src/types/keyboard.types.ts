export interface KeyboardShortcut {
  id: string;
  key: string;
  modifiers?: ('ctrl' | 'alt' | 'shift' | 'meta')[];
  description: string;
  category: 'navigation' | 'actions' | 'editing' | 'view' | 'export';
  action: () => void;
  enabled?: boolean;
}

export interface ShortcutCategory {
  id: string;
  name: string;
  icon?: string;
}

export const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  { id: 'navigation', name: 'Navigation', icon: 'compass' },
  { id: 'actions', name: 'Actions', icon: 'zap' },
  { id: 'editing', name: 'Editing', icon: 'edit' },
  { id: 'view', name: 'View', icon: 'eye' },
  { id: 'export', name: 'Export', icon: 'download' },
];

export const DEFAULT_SHORTCUTS: Omit<KeyboardShortcut, 'action' | 'enabled'>[] = [
  // Navigation
  { id: 'goto-data', key: '1', modifiers: ['ctrl'], description: 'Go to Data tab', category: 'navigation' },
  { id: 'goto-analytics', key: '2', modifiers: ['ctrl'], description: 'Go to Analytics tab', category: 'navigation' },
  { id: 'goto-charts', key: '3', modifiers: ['ctrl'], description: 'Go to Charts tab', category: 'navigation' },
  { id: 'goto-dashboard', key: '4', modifiers: ['ctrl'], description: 'Go to Dashboard tab', category: 'navigation' },
  { id: 'goto-settings', key: '5', modifiers: ['ctrl'], description: 'Go to Settings tab', category: 'navigation' },
  { id: 'goto-profile', key: '7', modifiers: ['ctrl'], description: 'Go to Profile', category: 'navigation' },
  
  // Actions
  { id: 'command-palette', key: 'k', modifiers: ['ctrl'], description: 'Open command palette', category: 'actions' },
  { id: 'open-file', key: 'o', modifiers: ['ctrl'], description: 'Open file', category: 'actions' },
  { id: 'new-query', key: 'n', modifiers: ['ctrl'], description: 'New query', category: 'actions' },
  { id: 'save', key: 's', modifiers: ['ctrl'], description: 'Save', category: 'actions' },
  { id: 'refresh', key: 'r', modifiers: ['ctrl'], description: 'Refresh data', category: 'actions' },
  { id: 'undo', key: 'z', modifiers: ['ctrl'], description: 'Undo', category: 'actions' },
  { id: 'redo', key: 'z', modifiers: ['ctrl', 'shift'], description: 'Redo', category: 'actions' },
  
  // View
  { id: 'toggle-sidebar', key: 'b', modifiers: ['ctrl'], description: 'Toggle sidebar', category: 'view' },
  { id: 'toggle-fullscreen', key: 'f', modifiers: ['ctrl', 'shift'], description: 'Toggle fullscreen', category: 'view' },
  { id: 'zoom-in', key: '=', modifiers: ['ctrl'], description: 'Zoom in', category: 'view' },
  { id: 'zoom-out', key: '-', modifiers: ['ctrl'], description: 'Zoom out', category: 'view' },
  { id: 'reset-zoom', key: '0', modifiers: ['ctrl'], description: 'Reset zoom', category: 'view' },
  
  // Export
  { id: 'export-modal', key: 'e', modifiers: ['ctrl', 'shift'], description: 'Open export modal', category: 'export' },
  { id: 'export-csv', key: 'e', modifiers: ['ctrl'], description: 'Export as CSV', category: 'export' },
  { id: 'export-excel', key: 'x', modifiers: ['ctrl', 'shift'], description: 'Export as Excel', category: 'export' },
  { id: 'print', key: 'p', modifiers: ['ctrl'], description: 'Print', category: 'export' },
  
  // Editing
  { id: 'copy', key: 'c', modifiers: ['ctrl'], description: 'Copy', category: 'editing' },
  { id: 'paste', key: 'v', modifiers: ['ctrl'], description: 'Paste', category: 'editing' },
  { id: 'cut', key: 'x', modifiers: ['ctrl'], description: 'Cut', category: 'editing' },
  { id: 'select-all', key: 'a', modifiers: ['ctrl'], description: 'Select all', category: 'editing' },
  { id: 'find', key: 'f', modifiers: ['ctrl'], description: 'Find', category: 'editing' },
];

export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  
  if (shortcut.modifiers) {
    if (shortcut.modifiers.includes('ctrl')) parts.push('⌘');
    if (shortcut.modifiers.includes('alt')) parts.push('⌥');
    if (shortcut.modifiers.includes('shift')) parts.push('⇧');
    if (shortcut.modifiers.includes('meta')) parts.push('⌘');
  }
  
  let key = shortcut.key.toUpperCase();
  const keyMap: Record<string, string> = {
    'ARROWUP': '↑',
    'ARROWDOWN': '↓',
    'ARROWLEFT': '←',
    'ARROWRIGHT': '→',
    'ENTER': '↵',
    'ESCAPE': 'Esc',
    'SPACE': 'Space',
    'TAB': 'Tab',
    'BACKSPACE': '⌫',
    'DELETE': 'Del',
    'HOME': 'Home',
    'END': 'End',
    'PAGEUP': 'PgUp',
    'PAGEDOWN': 'PgDn',
  };
  
  key = keyMap[key] || key;
  parts.push(key);
  
  return parts.join('');
}

export function matchShortcut(
  event: KeyboardEvent,
  shortcut: KeyboardShortcut
): boolean {
  const key = event.key.toLowerCase();
  const targetKey = shortcut.key.toLowerCase();
  
  if (key !== targetKey) return false;
  
  const modifiers = shortcut.modifiers || [];
  
  const ctrlRequired = modifiers.includes('ctrl');
  const altRequired = modifiers.includes('alt');
  const shiftRequired = modifiers.includes('shift');
  const metaRequired = modifiers.includes('meta');
  
  const ctrlPressed = event.ctrlKey || event.metaKey;
  const shiftPressed = event.shiftKey;
  const altPressed = event.altKey;
  const metaPressed = event.metaKey;
  
  if (ctrlRequired !== ctrlPressed) return false;
  if (shiftRequired !== shiftPressed) return false;
  if (altRequired !== altPressed) return false;
  if (metaRequired !== metaPressed) return false;
  
  return true;
}
