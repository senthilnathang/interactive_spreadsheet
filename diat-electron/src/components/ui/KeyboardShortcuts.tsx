import { X } from 'lucide-react';

interface Shortcut {
  key: string;
  description: string;
  category: string;
}

const shortcuts: Shortcut[] = [
  { key: 'Ctrl/Cmd + O', description: 'Open file', category: 'File' },
  { key: 'Ctrl/Cmd + E', description: 'Export analytics', category: 'File' },
  { key: 'Ctrl/Cmd + ,', description: 'Open settings', category: 'File' },
  { key: 'Ctrl/Cmd + S', description: 'Save current view', category: 'File' },
  { key: 'Ctrl/Cmd + P', description: 'Print / Export PDF', category: 'File' },
  { key: 'Escape', description: 'Close modal/dialog', category: 'Navigation' },
  { key: 'Tab', description: 'Next element', category: 'Navigation' },
  { key: 'Shift + Tab', description: 'Previous element', category: 'Navigation' },
  { key: 'Enter', description: 'Activate selected', category: 'Navigation' },
  { key: 'Arrow Keys', description: 'Navigate data cells', category: 'Data' },
  { key: 'Ctrl/Cmd + F', description: 'Find in data', category: 'Data' },
  { key: 'Ctrl/Cmd + A', description: 'Select all', category: 'Data' },
  { key: 'F11', description: 'Toggle fullscreen', category: 'View' },
  { key: 'Ctrl/Cmd + 1-7', description: 'Switch tabs (Preview/Summary/Pivot/etc)', category: 'View' },
];

export function KeyboardShortcutsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  const categories = [...new Set(shortcuts.map(s => s.category))];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div 
        className="bg-card border rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Keyboard Shortcuts</h2>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-auto max-h-[60vh]">
          {categories.map(category => (
            <div key={category} className="mb-6 last:mb-0">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">{category}</h3>
              <div className="space-y-2">
                {shortcuts
                  .filter(s => s.category === category)
                  .map((shortcut, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <span className="text-sm">{shortcut.description}</span>
                      <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">
                        {shortcut.key}
                      </kbd>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t bg-muted/50">
          <p className="text-xs text-muted-foreground text-center">
            Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">?</kbd> anytime to open this dialog
          </p>
        </div>
      </div>
    </div>
  );
}
