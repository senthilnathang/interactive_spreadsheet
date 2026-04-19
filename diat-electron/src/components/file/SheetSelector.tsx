import { useState, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface SheetSelectorProps {
  sheets: string[];
  selectedSheet: string;
  onSheetSelect: (sheetName: string) => void;
}

export function SheetSelector({ sheets, selectedSheet, onSheetSelect }: SheetSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = useCallback((sheet: string) => {
    onSheetSelect(sheet);
    setIsOpen(false);
  }, [onSheetSelect]);

  if (sheets.length <= 1) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm transition-colors"
      >
        <span className="font-medium">Sheet:</span>
        <span>{selectedSheet}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-1 w-48 bg-popover border rounded-lg shadow-lg z-50 py-1">
            {sheets.map((sheet) => (
              <button
                key={sheet}
                onClick={() => handleSelect(sheet)}
                className={`
                  w-full flex items-center justify-between px-3 py-2 text-sm text-left
                  hover:bg-muted transition-colors
                  ${sheet === selectedSheet ? 'bg-muted' : ''}
                `}
              >
                <span>{sheet}</span>
                {sheet === selectedSheet && (
                  <Check className="w-4 h-4 text-primary" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
