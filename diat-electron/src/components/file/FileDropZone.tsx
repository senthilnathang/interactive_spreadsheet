import { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { useFileParser } from '@/hooks/useFileParser';
import { useFileStore } from '@/store/fileStore';

const ACCEPTED_EXTENSIONS = ['.csv', '.xls', '.xlsx', '.ods'];

export function FileDropZone() {
  const [isDragging, setIsDragging] = useState(false);
  const [dragError, setDragError] = useState<string | null>(null);
  const { handleDrop, openFileDialog, progress } = useFileParser();
  const { loading, error } = useFileStore();

  const validateFile = useCallback((file: File): string | null => {
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      return `Invalid file type. Accepted: ${ACCEPTED_EXTENSIONS.join(', ')}`;
    }
    return null;
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setDragError(null);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDropEvent = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) {
      setDragError('No files detected');
      return;
    }
    
    const file = files[0];
    const validationError = validateFile(file);
    
    if (validationError) {
      setDragError(validationError);
      return;
    }
    
    setDragError(null);
    await handleDrop(file);
  }, [handleDrop, validateFile]);

  const handleBrowse = useCallback(async () => {
    setDragError(null);
    await openFileDialog();
  }, [openFileDialog]);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <div
        className={`
          relative w-full max-w-2xl border-2 border-dashed rounded-xl p-12
          transition-all duration-200 cursor-pointer
          ${isDragging 
            ? 'border-primary bg-primary/10 scale-[1.02]' 
            : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/50'
          }
          ${loading ? 'pointer-events-none opacity-50' : ''}
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDropEvent}
        onClick={handleBrowse}
      >
        {progress > 0 && progress < 100 && (
          <div className="absolute inset-0 bg-background/80 rounded-xl flex items-center justify-center z-10">
            <div className="w-48">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-center text-sm text-muted-foreground mt-2">
                Processing... {progress}%
              </p>
            </div>
          </div>
        )}
        
        <div className="flex flex-col items-center gap-4">
          <div className={`
            p-4 rounded-full transition-colors
            ${isDragging ? 'bg-primary/20' : 'bg-muted'}
          `}>
            {isDragging ? (
              <FileSpreadsheet className="w-12 h-12 text-primary" />
            ) : (
              <Upload className="w-12 h-12 text-muted-foreground" />
            )}
          </div>
          
          <div className="text-center">
            <p className="text-lg font-medium">
              {isDragging ? 'Drop your file here' : 'Drag & drop your file'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              or click to browse
            </p>
          </div>
          
          <div className="flex gap-2 mt-2">
            {ACCEPTED_EXTENSIONS.map((ext) => (
              <span
                key={ext}
                className="px-2 py-1 text-xs bg-muted rounded-md text-muted-foreground"
              >
                {ext.toUpperCase()}
              </span>
            ))}
          </div>
          
          {dragError && (
            <div className="flex items-center gap-2 text-destructive mt-2">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">{dragError}</span>
            </div>
          )}
          
          {error && (
            <div className="flex items-center gap-2 text-destructive mt-2">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
