import { Database, TrendingUp, Shuffle, List } from 'lucide-react';
import type { SamplingConfig } from '@/hooks/useDataSampling';

interface SamplingPanelProps {
  config: SamplingConfig;
  originalSize: number;
  sampledSize: number;
  onEnabledChange: (enabled: boolean) => void;
  onSizeChange: (size: number) => void;
  onMethodChange: (method: 'first' | 'random' | 'stratified') => void;
}

export function SamplingPanel({
  config,
  originalSize,
  sampledSize,
  onEnabledChange,
  onSizeChange,
  onMethodChange,
}: SamplingPanelProps) {
  const methods = [
    { id: 'first' as const, label: 'First N', icon: List, desc: 'Take first rows' },
    { id: 'random' as const, label: 'Random', icon: Shuffle, desc: 'Random selection' },
    { id: 'stratified' as const, label: 'Stratified', icon: TrendingUp, desc: 'Balanced sampling' },
  ];

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Database className="w-5 h-5 text-muted-foreground" />
        <div>
          <h3 className="font-semibold">Large Dataset Mode</h3>
          <p className="text-sm text-muted-foreground">
            {originalSize.toLocaleString()} rows detected. Sampling enabled for better performance.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm">Enable Sampling</span>
        <button
          onClick={() => onEnabledChange(!config.enabled)}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            config.enabled ? 'bg-primary' : 'bg-muted'
          }`}
          role="switch"
          aria-checked={config.enabled}
        >
          <span
            className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
              config.enabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {config.enabled && (
        <>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Sample Size</span>
              <span className="font-mono">{sampledSize.toLocaleString()} / {originalSize.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="1000"
              max={Math.min(originalSize, 50000)}
              step="1000"
              value={config.sampleSize}
              onChange={e => onSizeChange(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1K</span>
              <span>50K</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium">Sampling Method</span>
            <div className="grid grid-cols-3 gap-2">
              {methods.map(({ id, label, icon: Icon, desc }) => (
                <button
                  key={id}
                  onClick={() => onMethodChange(id)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors ${
                    config.method === id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs font-medium">{label}</span>
                  <span className="text-[10px] text-muted-foreground">{desc}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
        Sampling is applied to analytics calculations only. Export uses full dataset.
      </div>
    </div>
  );
}
