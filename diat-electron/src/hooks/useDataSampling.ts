import { useState, useCallback, useMemo } from 'react';

export interface SamplingConfig {
  enabled: boolean;
  sampleSize: number;
  method: 'first' | 'random' | 'stratified';
}

const LARGE_FILE_THRESHOLD = 50000;
const DEFAULT_SAMPLE_SIZE = 10000;

export function useDataSampling<T extends Record<string, unknown>>(data: T[]) {
  const [config, setConfig] = useState<SamplingConfig>({
    enabled: false,
    sampleSize: DEFAULT_SAMPLE_SIZE,
    method: 'first',
  });

  const isLargeFile = useMemo(() => data.length > LARGE_FILE_THRESHOLD, [data.length]);
  const samplingRatio = useMemo(() => {
    if (!isLargeFile || !config.enabled) return 1;
    return Math.min(1, config.sampleSize / data.length);
  }, [data.length, isLargeFile, config.enabled, config.sampleSize]);

  const sampledData = useMemo(() => {
    if (!config.enabled || data.length <= LARGE_FILE_THRESHOLD) {
      return data;
    }

    const sampleSize = Math.min(config.sampleSize, data.length);

    switch (config.method) {
      case 'random': {
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, sampleSize);
      }
      case 'stratified': {
        const groups = new Map<string, T[]>();
        const firstCol = Object.keys(data[0] || {})[0];
        
        if (!firstCol) return data.slice(0, sampleSize);

        data.forEach(row => {
          const key = String(row[firstCol] || 'unknown');
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(row);
        });

        const samplesPerGroup = Math.floor(sampleSize / groups.size);
        const result: T[] = [];
        
        groups.forEach(group => {
          if (group.length <= samplesPerGroup) {
            result.push(...group);
          } else {
            const shuffled = [...group].sort(() => Math.random() - 0.5);
            result.push(...shuffled.slice(0, samplesPerGroup));
          }
        });

        return result;
      }
      case 'first':
      default:
        return data.slice(0, sampleSize);
    }
  }, [data, config]);

  const setSamplingEnabled = useCallback((enabled: boolean) => {
    setConfig(prev => ({ ...prev, enabled }));
  }, []);

  const setSampleSize = useCallback((size: number) => {
    setConfig(prev => ({ ...prev, sampleSize: Math.max(1000, Math.min(size, data.length)) }));
  }, [data.length]);

  const setSamplingMethod = useCallback((method: 'first' | 'random' | 'stratified') => {
    setConfig(prev => ({ ...prev, method }));
  }, []);

  return {
    isLargeFile,
    samplingConfig: config,
    samplingRatio,
    sampledData,
    originalSize: data.length,
    sampledSize: sampledData.length,
    setSamplingEnabled,
    setSampleSize,
    setSamplingMethod,
    autoSample: !config.enabled && isLargeFile,
  };
}
