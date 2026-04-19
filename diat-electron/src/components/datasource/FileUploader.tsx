import React, { useState, useCallback } from 'react';
import { Upload, FileSpreadsheet, FileJson, AlertCircle, CheckCircle2 } from 'lucide-react';

interface FileUploaderProps {
  onUpload: (files: File[]) => void;
  onCancel: () => void;
}

const SUPPORTED_FORMATS = {
  csv: { label: 'CSV', icon: <FileSpreadsheet className="w-5 h-5" />, color: 'text-green-400' },
  xlsx: { label: 'Excel', icon: <FileSpreadsheet className="w-5 h-5" />, color: 'text-emerald-400' },
  xls: { label: 'Excel', icon: <FileSpreadsheet className="w-5 h-5" />, color: 'text-emerald-400' },
  ods: { label: 'ODS', icon: <FileSpreadsheet className="w-5 h-5" />, color: 'text-teal-400' },
  json: { label: 'JSON', icon: <FileJson className="w-5 h-5" />, color: 'text-yellow-400' },
  parquet: { label: 'Parquet', icon: <FileSpreadsheet className="w-5 h-5" />, color: 'text-orange-400' },
};

export function FileUploader({ onUpload, onCancel }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const validateFile = (file: File): boolean => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const supportedExtensions = Object.keys(SUPPORTED_FORMATS);
    
    if (!ext || !supportedExtensions.includes(ext)) {
      setError(`Unsupported file type: .${ext}. Supported: ${supportedExtensions.join(', ')}`);
      return false;
    }
    
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      setError(`File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 100MB`);
      return false;
    }
    
    return true;
  };

  const handleFiles = useCallback((newFiles: FileList | File[]) => {
    setError(null);
    const validFiles: File[] = [];
    
    Array.from(newFiles).forEach(file => {
      if (validateFile(file)) {
        validFiles.push(file);
      }
    });
    
    if (validFiles.length > 0) {
      setFiles(validFiles);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  const handleUpload = () => {
    if (files.length > 0) {
      onUpload(files);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const getFileExtension = (filename: string): string => {
    return filename.split('.').pop()?.toLowerCase() || '';
  };

  return (
    <div className="space-y-6">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center transition-all
          ${isDragging 
            ? 'border-primary bg-primary/10' 
            : 'border-slate-600 hover:border-slate-500 bg-slate-700/30'
          }
        `}
      >
        <input
          type="file"
          multiple
          accept=".csv,.xlsx,.xls,.ods,.json,.parquet"
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        
        <div className="flex flex-col items-center gap-4">
          <div className={`p-4 rounded-full ${isDragging ? 'bg-primary/20' : 'bg-slate-700'}`}>
            <Upload className={`w-8 h-8 ${isDragging ? 'text-primary' : 'text-slate-400'}`} />
          </div>
          
          <div>
            <p className="text-lg font-medium text-slate-200">
              {isDragging ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              or click to browse
            </p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {Object.entries(SUPPORTED_FORMATS).map(([ext, config]) => (
              <span
                key={ext}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-slate-700 ${config.color}`}
              >
                {config.icon}
                {config.label}
              </span>
            ))}
          </div>
          
          <p className="text-xs text-slate-500 mt-2">
            Maximum file size: 100MB
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-300">Selected Files:</h3>
          <div className="space-y-2">
            {files.map((file, index) => {
              const ext = getFileExtension(file.name);
              const config = SUPPORTED_FORMATS[ext as keyof typeof SUPPORTED_FORMATS];
              
              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-slate-700/50 rounded-xl border border-slate-600"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-slate-600 ${config?.color || 'text-slate-400'}`}>
                      {config?.icon || <FileSpreadsheet className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-medium text-slate-200">{file.name}</p>
                      <p className="text-sm text-slate-400">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
        <button
          onClick={onCancel}
          className="px-6 py-2.5 text-slate-300 hover:bg-slate-700 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleUpload}
          disabled={files.length === 0}
          className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Import {files.length > 0 ? `${files.length} file${files.length > 1 ? 's' : ''}` : 'File'}
        </button>
      </div>
    </div>
  );
}
