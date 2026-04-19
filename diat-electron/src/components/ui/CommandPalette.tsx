import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Search,
  Command,
  Compass,
  Zap,
  Edit3,
  Eye,
  Download,
  ChevronRight,
  X,
  Keyboard,
  CheckCircle,
} from 'lucide-react';
import type { KeyboardShortcut } from '@/types/keyboard.types';
import { formatShortcut, SHORTCUT_CATEGORIES, DEFAULT_SHORTCUTS } from '@/types/keyboard.types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  shortcuts?: KeyboardShortcut[];
}

const categoryIcons: Record<string, React.ReactNode> = {
  navigation: <Compass className="w-4 h-4" />,
  actions: <Zap className="w-4 h-4" />,
  editing: <Edit3 className="w-4 h-4" />,
  view: <Eye className="w-4 h-4" />,
  export: <Download className="w-4 h-4" />,
};

export function CommandPalette({ isOpen, onClose, shortcuts = [] }: CommandPaletteProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'commands' | 'shortcuts'>('commands');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const allCommands = useMemo(() => {
    if (shortcuts.length > 0) {
      return shortcuts.map((s) => ({
        ...s,
        formattedKey: formatShortcut(s),
      }));
    }
    return DEFAULT_SHORTCUTS.map((s) => ({
      ...s,
      action: () => {},
      enabled: true,
      formattedKey: formatShortcut({ ...s, modifiers: s.modifiers || [] } as KeyboardShortcut),
    }));
  }, [shortcuts]);

  const filteredCommands = useMemo(() => {
    if (!search.trim()) return allCommands;
    const searchLower = search.toLowerCase();
    return allCommands.filter(
      (cmd) =>
        cmd.description.toLowerCase().includes(searchLower) ||
        cmd.id.toLowerCase().includes(searchLower) ||
        cmd.category.toLowerCase().includes(searchLower)
    );
  }, [allCommands, search]);

  const groupedCommands = useMemo(() => {
    const groups: Record<string, typeof filteredCommands> = {};
    filteredCommands.forEach((cmd) => {
      if (!groups[cmd.category]) {
        groups[cmd.category] = [];
      }
      groups[cmd.category].push(cmd);
    });
    return groups;
  }, [filteredCommands]);

  const executeCommand = useCallback(
    (command: (typeof filteredCommands)[0]) => {
      if (command.enabled !== false) {
        command.action();
        onClose();
        setSearch('');
      }
    },
    [onClose]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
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
          if (filteredCommands[selectedIndex]) {
            executeCommand(filteredCommands[selectedIndex]);
          }
          break;
        case 'Escape':
          event.preventDefault();
          onClose();
          setSearch('');
          break;
      }
    },
    [filteredCommands, selectedIndex, executeCommand, onClose]
  );

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
        setSearch('');
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-700">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search commands and shortcuts..."
            className="flex-1 bg-transparent text-slate-200 placeholder-slate-500 outline-none text-base"
          />
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="flex border-b border-slate-700">
          <button
            onClick={() => setActiveTab('commands')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'commands'
                ? 'text-blue-400 border-b-2 border-blue-400 bg-slate-800/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Commands
          </button>
          <button
            onClick={() => setActiveTab('shortcuts')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'shortcuts'
                ? 'text-blue-400 border-b-2 border-blue-400 bg-slate-800/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Keyboard className="w-4 h-4 inline mr-1" />
            Shortcuts
          </button>
        </div>

        <div
          ref={listRef}
          className="max-h-[300px] overflow-y-auto p-2"
          onClick={(e) => e.stopPropagation()}
        >
          {activeTab === 'commands' ? (
            filteredCommands.length === 0 ? (
              <div className="px-4 py-8 text-center text-slate-500">
                No commands found
              </div>
            ) : (
              Object.entries(groupedCommands).map(([category, commands]) => (
                <div key={category} className="mb-2">
                  <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    {categoryIcons[category]}
                    {category}
                  </div>
                  {commands.map((command, idx) => {
                    const globalIndex = filteredCommands.indexOf(command);
                    return (
                      <button
                        key={command.id}
                        onClick={() => executeCommand(command)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                          selectedIndex === globalIndex
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'text-slate-300 hover:bg-slate-800'
                        } ${command.enabled === false ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          {selectedIndex === globalIndex && (
                            <ChevronRight className="w-4 h-4 text-blue-400" />
                          )}
                          <span className="text-sm">
                            {command.description}
                          </span>
                          {command.enabled === false && (
                            <span className="text-xs text-slate-500">
                              (Disabled)
                            </span>
                          )}
                        </div>
                        <kbd className="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400 font-mono">
                          {command.formattedKey}
                        </kbd>
                      </button>
                    );
                  })}
                </div>
              ))
            )
          ) : (
            <div className="space-y-4 p-2">
              {SHORTCUT_CATEGORIES.map((cat) => (
                <div key={cat.id}>
                  <div className="px-2 py-1 text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    {categoryIcons[cat.id]}
                    {cat.name}
                  </div>
                  <div className="space-y-1">
                    {DEFAULT_SHORTCUTS.filter((s) => s.category === cat.id).map(
                      (shortcut) => (
                        <div
                          key={shortcut.id}
                          className="flex items-center justify-between px-3 py-1.5 rounded hover:bg-slate-800/50"
                        >
                          <span className="text-sm text-slate-300">
                            {shortcut.description}
                          </span>
                          <kbd className="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400 font-mono">
                            {formatShortcut({
                              ...shortcut,
                              modifiers: shortcut.modifiers || [],
                            } as KeyboardShortcut)}
                          </kbd>
                        </div>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-700 bg-slate-800/50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">↵</kbd>
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">esc</kbd>
              close
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Command className="w-3 h-3" />
            <span>K to toggle</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ShortcutDisplayProps {
  shortcuts: KeyboardShortcut[];
  compact?: boolean;
}

export function ShortcutDisplay({ shortcuts, compact = false }: ShortcutDisplayProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-1">
        {shortcuts.map((s, i) => (
          <kbd
            key={i}
            className="px-1.5 py-0.5 bg-slate-700 rounded text-xs text-slate-300 font-mono"
          >
            {formatShortcut(s)}
          </kbd>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {shortcuts.map((s, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">{s.description}</span>
          <kbd className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300 font-mono">
            {formatShortcut(s)}
          </kbd>
        </div>
      ))}
    </div>
  );
}
