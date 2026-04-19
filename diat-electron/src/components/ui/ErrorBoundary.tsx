import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw, Bug, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showDetails: false };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo.componentStack);
    this.setState({ errorInfo });
    this.props.onError?.(error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
  };

  handleCopyError = () => {
    const { error, errorInfo } = this.state;
    const errorText = [
      `Error: ${error?.message || 'Unknown error'}`,
      '',
      'Component Stack:',
      errorInfo?.componentStack || 'No component stack available',
    ].join('\n');
    
    navigator.clipboard.writeText(errorText);
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, showDetails } = this.state;

      return (
        <div className="flex flex-col items-center justify-center h-full p-4 sm:p-8 text-center">
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 sm:p-8 max-w-lg w-full animate-scale-in">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            
            <h2 className="text-xl sm:text-2xl font-bold text-slate-200 mb-2">
              Oops! Something went wrong
            </h2>
            
            <p className="text-slate-400 mb-4 text-sm sm:text-base">
              {error?.message || 'An unexpected error occurred'}
            </p>

            {this.props.showDetails !== false && (
              <div className="mb-4">
                <button
                  onClick={() => this.setState(s => ({ ...s, showDetails: !s.showDetails }))}
                  className="flex items-center gap-2 mx-auto text-sm text-slate-400 hover:text-slate-300 transition-colors"
                >
                  {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  {showDetails ? 'Hide' : 'Show'} error details
                </button>

                {showDetails && error && (
                  <div className="mt-3 text-left bg-slate-900/50 rounded-lg p-4 max-h-48 overflow-auto">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-slate-500 uppercase">Error</span>
                      <button
                        onClick={this.handleCopyError}
                        className="text-slate-500 hover:text-slate-300 transition-colors"
                        title="Copy error"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    <pre className="text-xs text-red-400 font-mono whitespace-pre-wrap break-all">
                      {error.message}
                    </pre>
                    
                    {this.state.errorInfo?.componentStack && (
                      <>
                        <div className="flex items-center justify-between mt-3 mb-2">
                          <span className="text-xs font-medium text-slate-500 uppercase">Stack Trace</span>
                        </div>
                        <pre className="text-xs text-slate-400 font-mono whitespace-pre-wrap break-all">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={this.handleReset}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-all hover:scale-105"
              >
                <RefreshCw className="w-5 h-5" />
                Try Again
              </button>
              
              <button
                onClick={() => window.location.reload()}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-slate-200 rounded-xl hover:bg-slate-600 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Page
              </button>
            </div>

            <p className="mt-6 text-xs text-slate-500">
              If this problem persists, please report it to the development team.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface AsyncErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface AsyncErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class AsyncErrorBoundary extends Component<AsyncErrorBoundaryProps, AsyncErrorBoundaryState> {
  constructor(props: AsyncErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): AsyncErrorBoundaryState {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex flex-col items-center justify-center p-4 text-center">
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 max-w-sm">
            <div className="flex items-center gap-3 mb-2">
              <Bug className="w-5 h-5 text-red-400" />
              <h3 className="font-semibold text-red-400">Operation Failed</h3>
            </div>
            <p className="text-sm text-slate-400 mb-3">
              {this.state.error?.message || 'Something went wrong'}
            </p>
            <button
              onClick={this.handleReset}
              className="text-sm text-red-400 hover:text-red-300 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
