import { FileSpreadsheet, Calendar, HardDrive, Layers } from 'lucide-react';
import type { FileMetadata } from '@/types/file.types';
import { formatFileSize } from '@/lib/parser';

interface FileMetaCardProps {
  metadata: FileMetadata;
  totalRows?: number;
  totalCols?: number;
}

export function FileMetaCard({ metadata, totalRows = 0, totalCols = 0 }: FileMetaCardProps) {
  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div className="bg-card border rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <FileSpreadsheet className="w-6 h-6 text-primary" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate" title={metadata.name}>
            {metadata.name}
          </h3>
          
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <HardDrive className="w-4 h-4" />
              <span>{formatFileSize(metadata.size)}</span>
            </div>
            
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(metadata.modified)}</span>
            </div>
            
            <div className="flex items-center gap-2 text-muted-foreground">
              <Layers className="w-4 h-4" />
              <span>
                {metadata.sheets.length} sheet{metadata.sheets.length > 1 ? 's' : ''}
              </span>
            </div>
            
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-foreground">{totalRows.toLocaleString()}</span>
              <span>rows</span>
            </div>
          </div>
          
          {metadata.sheets.length > 1 && (
            <div className="mt-2 text-sm text-muted-foreground">
              Sheets: {metadata.sheets.join(', ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
