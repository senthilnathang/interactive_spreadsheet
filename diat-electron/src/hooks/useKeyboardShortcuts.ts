import { useEffect, useCallback, useState, useRef } from 'react';
import type { KeyboardShortcut } from '@/types/keyboard.types';
import { matchShortcut, DEFAULT_SHORTCUTS, formatShortcut } from '@/types/keyboard.types';

export interface UseKeyboardShortcutsOptions {
  shortcuts?: KeyboardShortcut[];
  enabled?: boolean;
  ignoreInputFields?: boolean;
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions = {}) {
  const { shortcuts = [], enabled = true, ignoreInputFields = true } = options;
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const commandPaletteCallback = useRef<((open: boolean) => void) | null>(null);

  const allShortcuts = shortcuts.length > 0 ? shortcuts : [];

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      if (ignoreInputFields) {
        const target = event.target as HTMLElement;
        const isInputField =
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.closest('.ql-editor') ||
          target.closest('[contenteditable="true"]');

        if (isInputField) {
          if (event.key === 'Escape') {
            (target as HTMLElement).blur?.();
          }
          return;
        }
      }

      for (const shortcut of allShortcuts) {
        if (shortcut.enabled === false) continue;

        if (matchShortcut(event, shortcut)) {
          event.preventDefault();
          event.stopPropagation();
          shortcut.action();
          return;
        }
      }
    },
    [allShortcuts, enabled, ignoreInputFields]
  );

  useEffect(() => {
    if (enabled) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [enabled, handleKeyDown]);

  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);
  const toggleCommandPalette = useCallback(
    () => setIsCommandPaletteOpen((prev) => !prev),
    []
  );

  const registerCommandPaletteCallback = useCallback(
    (callback: (open: boolean) => void) => {
      commandPaletteCallback.current = callback;
    },
    []
  );

  useEffect(() => {
    if (commandPaletteCallback.current) {
      commandPaletteCallback.current(isCommandPaletteOpen);
    }
  }, [isCommandPaletteOpen]);

  return {
    isCommandPaletteOpen,
    openCommandPalette,
    closeCommandPalette,
    toggleCommandPalette,
    registerCommandPaletteCallback,
  };
}

export function useCommandPaletteSearch(commands: KeyboardShortcut[]) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredCommands = commands.filter((cmd) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      cmd.description.toLowerCase().includes(searchLower) ||
      cmd.id.toLowerCase().includes(searchLower) ||
      cmd.category.toLowerCase().includes(searchLower)
    );
  });

  const executeSelected = useCallback(() => {
    const command = filteredCommands[selectedIndex];
    if (command) {
      command.action();
    }
  }, [filteredCommands, selectedIndex]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          event.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
          break;
        case 'Enter':
          event.preventDefault();
          executeSelected();
          break;
        case 'Escape':
          event.preventDefault();
          setSearch('');
          break;
      }
    },
    [filteredCommands.length, executeSelected]
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  return {
    search,
    setSearch,
    selectedIndex,
    setSelectedIndex,
    filteredCommands,
    executeSelected,
    handleKeyDown,
  };
}

export function createShortcutHook(
  getShortcuts: () => KeyboardShortcut[],
  options?: { enabled?: boolean }
) {
  return () => {
    const [shortcuts, setShortcuts] = useState<KeyboardShortcut[]>(getShortcuts());
    const [enabled, setEnabled] = useState(options?.enabled ?? true);

    useKeyboardShortcuts({
      shortcuts,
      enabled,
      ignoreInputFields: true,
    });

    const updateShortcuts = useCallback(() => {
      setShortcuts(getShortcuts());
    }, [getShortcuts]);

    return {
      shortcuts,
      updateShortcuts,
      enabled,
      setEnabled,
      shortcutList: shortcuts.map((s) => ({
        ...s,
        formatted: formatShortcut(s),
      })),
    };
  };
}
