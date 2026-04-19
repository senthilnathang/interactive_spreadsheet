import { useState, useCallback, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle, Loader2 } from 'lucide-react';
import { createContext, useContext, ReactNode } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
  description?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (type: ToastType, message: string, description?: string, duration?: number) => string;
  removeToast: (id: string) => void;
  success: (message: string, description?: string) => string;
  error: (message: string, description?: string) => string;
  info: (message: string, description?: string) => string;
  warning: (message: string, description?: string) => string;
  loading: (message: string, description?: string) => string;
  updateToast: (id: string, updates: Partial<Omit<Toast, 'id'>>) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const updateToast = useCallback((id: string, updates: Partial<Omit<Toast, 'id'>>) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  const addToast = useCallback((type: ToastType, message: string, description?: string, duration = 5000) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const toast: Toast = { id, type, message, description, duration };
    
    setToasts(prev => [...prev, toast]);

    if (duration > 0 && type !== 'loading') {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }

    return id;
  }, [removeToast]);

  const value: ToastContextType = {
    toasts,
    addToast,
    removeToast,
    updateToast,
    success: (message, description) => addToast('success', message, description),
    error: (message, description) => addToast('error', message, description, 8000),
    info: (message, description) => addToast('info', message, description),
    warning: (message, description) => addToast('warning', message, description),
    loading: (message, description) => addToast('loading', message, description, 0),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
  loading: Loader2,
};

const colorMap = {
  success: 'bg-green-500/95 border-green-600',
  error: 'bg-red-500/95 border-red-600',
  info: 'bg-blue-500/95 border-blue-600',
  warning: 'bg-yellow-500/95 border-yellow-600',
  loading: 'bg-slate-700/95 border-slate-600',
};

const iconColorMap = {
  success: 'text-green-100',
  error: 'text-red-100',
  info: 'text-blue-100',
  warning: 'text-yellow-100',
  loading: 'text-white animate-spin',
};

const borderAccentMap = {
  success: 'border-l-4 border-l-green-400',
  error: 'border-l-4 border-l-red-400',
  info: 'border-l-4 border-l-blue-400',
  warning: 'border-l-4 border-l-yellow-400',
  loading: 'border-l-4 border-l-primary',
};

export function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: string) => void }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (toasts.length > 0) {
      setIsVisible(true);
    }
  }, [toasts.length]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full sm:w-auto">
      {toasts.map((toast, index) => {
        const Icon = iconMap[toast.type];
        return (
          <div
            key={toast.id}
            className={`
              ${colorMap[toast.type]} ${borderAccentMap[toast.type]}
              border backdrop-blur-md rounded-lg p-4 shadow-xl 
              flex items-start gap-3 
              transition-all duration-300 ease-out
              ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
            `}
            style={{ 
              animationDelay: `${index * 50}ms`,
              marginBottom: `${index * 8}px`
            }}
          >
            <Icon className={`w-5 h-5 flex-shrink-0 ${iconColorMap[toast.type]}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">{toast.message}</p>
              {toast.description && (
                <p className="text-xs text-white/70 mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => onRemove(toast.id)}
              className="text-white/60 hover:text-white transition-colors flex-shrink-0 p-1 -m-1 hover:bg-white/10 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ToastExample() {
  const { success, error, info, warning, loading } = useToast();

  return (
    <div className="p-8 space-y-4">
      <h2 className="text-xl font-bold">Toast Examples</h2>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => success('Success!', 'Your changes have been saved')}
          className="px-4 py-2 bg-green-500 text-white rounded-lg"
        >
          Success
        </button>
        <button
          onClick={() => error('Error occurred', 'Please try again later')}
          className="px-4 py-2 bg-red-500 text-white rounded-lg"
        >
          Error
        </button>
        <button
          onClick={() => info('New update', 'Version 2.0 is available')}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg"
        >
          Info
        </button>
        <button
          onClick={() => warning('Warning', 'This action cannot be undone')}
          className="px-4 py-2 bg-yellow-500 text-white rounded-lg"
        >
          Warning
        </button>
        <button
          onClick={() => loading('Processing...', 'Please wait while we process your request')}
          className="px-4 py-2 bg-slate-500 text-white rounded-lg"
        >
          Loading
        </button>
      </div>
    </div>
  );
}
