import { useRef, useCallback, useState, useEffect } from 'react';

interface WorkerMessage {
  type: string;
  result?: unknown;
  progress?: number;
}

export function useAnalyticsWorker() {
  const workerRef = useRef<Worker | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    workerRef.current = new Worker(
      new URL('../workers/analytics.worker.ts', import.meta.url),
      { type: 'module' }
    );

    workerRef.current.onmessage = (e: MessageEvent<WorkerMessage>) => {
      if (e.data.type === 'progress') {
        setProgress(e.data.progress || 0);
      } else if (e.data.type === 'correlation-result' || e.data.type === 'stats-result') {
        setIsProcessing(false);
        setProgress(100);
      }
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const computeCorrelation = useCallback((data: Record<string, number[]>): Promise<unknown> => {
    return new Promise((resolve) => {
      if (!workerRef.current) {
        resolve(null);
        return;
      }

      setIsProcessing(true);
      setProgress(0);

      const handler = (e: MessageEvent<WorkerMessage>) => {
        if (e.data.type === 'correlation-result') {
          workerRef.current?.removeEventListener('message', handler);
          resolve(e.data.result);
        }
      };

      workerRef.current.addEventListener('message', handler);
      workerRef.current.postMessage({ type: 'correlation', data });
    });
  }, []);

  const computeStats = useCallback((values: number[]): Promise<unknown> => {
    return new Promise((resolve) => {
      if (!workerRef.current) {
        resolve(null);
        return;
      }

      setIsProcessing(true);

      const handler = (e: MessageEvent<WorkerMessage>) => {
        if (e.data.type === 'stats-result') {
          workerRef.current?.removeEventListener('message', handler);
          setIsProcessing(false);
          resolve(e.data.result);
        }
      };

      workerRef.current.addEventListener('message', handler);
      workerRef.current.postMessage({ type: 'stats', values });
    });
  }, []);

  return {
    computeCorrelation,
    computeStats,
    isProcessing,
    progress,
  };
}
