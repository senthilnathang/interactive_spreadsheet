import { useState, useMemo, useCallback, memo } from 'react';
import { 
  Paintbrush, 
  Palette, 
  BarChart3, 
  CheckCircle, 
  X, 
  Plus, 
  Trash2,
  ChevronDown,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export type RuleType = 'value' | 'duplicate' | 'unique' | 'empty' | 'formula';
export type ConditionType = 'between' | 'notBetween' | 'greater' | 'less' | 'equal' | 'notEqual' | 'contains' | 'startsWith' | 'endsWith';
export type FormatType = 'colorScale' | 'dataBar' | 'iconSet' | 'highlight';

interface ColorStop {
  value: number;
  color: string;
}

interface ConditionalRule {
  id: string;
  name: string;
  type: RuleType;
  column: string;
  condition?: ConditionType;
  value1?: number | string;
  value2?: number | string;
  formatType: FormatType;
  colors?: string[];
  colorStops?: ColorStop[];
  iconSet?: 'arrows' | 'traffic' | 'shapes' | 'stars';
  applyTo: 'cell' | 'row';
}

const presetColorScales: { name: string; colors: string[] }[] = [
  { name: 'Green-Yellow-Red', colors: ['#22c55e', '#eab308', '#ef4444'] },
  { name: 'Blue-White-Red', colors: ['#3b82f6', '#ffffff', '#ef4444'] },
  { name: 'Purple-White-Orange', colors: ['#8b5cf6', '#ffffff', '#f97316'] },
  { name: 'Green-White', colors: ['#22c55e', '#ffffff'] },
  { name: 'Red-White', colors: ['#ef4444', '#ffffff'] },
];

const presetIcons: { name: string; set: 'arrows' | 'traffic' | 'shapes' | 'stars'; values: number[] }[] = [
  { name: '3 Arrows', set: 'arrows', values: [33, 66] },
  { name: '3 Traffic Lights', set: 'traffic', values: [33, 66] },
  { name: '3 Shapes', set: 'shapes', values: [33, 66] },
  { name: '3 Stars', set: 'stars', values: [33, 66] },
  { name: '5 Arrows', set: 'arrows', values: [20, 40, 60, 80] },
];

interface ConditionalFormattingProps {
  columns: string[];
  data: Record<string, unknown>[];
  onApply?: (rules: ConditionalRule[], formattedData: Record<string, unknown>[]) => void;
}

function ColorPicker({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  const presets = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];
  
  return (
    <div className="relative">
      <input
        type="color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 h-8 rounded cursor-pointer border-0"
      />
      <div className="absolute top-full left-0 mt-1 p-2 bg-card border rounded shadow-lg z-10 grid grid-cols-4 gap-1">
        {presets.map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            className="w-6 h-6 rounded border-2"
            style={{ backgroundColor: c, borderColor: c === color ? '#000' : 'transparent' }}
          />
        ))}
      </div>
    </div>
  );
}

function ColorScalePreview({ colors }: { colors: string[] }) {
  return (
    <div className="flex h-4 rounded overflow-hidden">
      {colors.map((color, i) => (
        <div key={i} style={{ backgroundColor: color, flex: 1 }} />
      ))}
    </div>
  );
}

export const ConditionalFormatting = memo(function ConditionalFormatting({
  columns,
  data,
  onApply,
}: ConditionalFormattingProps) {
  const [rules, setRules] = useState<ConditionalRule[]>([]);
  const [activeRule, setActiveRule] = useState<string | null>(null);
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState<Partial<ConditionalRule>>({
    type: 'value',
    column: columns[0] || '',
    formatType: 'colorScale',
    condition: 'between',
  });

  const getColumnValues = useCallback((column: string): (number | string)[] => {
    return data.map(row => row[column]).filter(v => v !== null && v !== undefined) as (number | string)[];
  }, [data]);

  const applyColorScale = useCallback((values: number[], colors: string[], min?: number, max?: number): string[] => {
    const minVal = min ?? Math.min(...values);
    const maxVal = max ?? Math.max(...values);
    const range = maxVal - minVal || 1;
    
    return values.map(v => {
      const ratio = (Number(v) - minVal) / range;
      const colorIndex = Math.min(Math.floor(ratio * (colors.length - 1)), colors.length - 1);
      return colors[colorIndex];
    });
  }, []);

  const applyDataBar = useCallback((values: number[], color: string): { value: number; percentage: number; color: string }[] => {
    const max = Math.max(...values.map(Math.abs));
    return values.map(v => ({
      value: Number(v),
      percentage: max > 0 ? (Math.abs(Number(v)) / max) * 100 : 0,
      color,
    }));
  }, []);

  const applyIconSet = useCallback((values: number[], set: string, thresholds: number[]): string[] => {
    const normalized = values.map(v => Number(v));
    const max = Math.max(...normalized.map(Math.abs)) || 1;
    
    return normalized.map(v => {
      const ratio = Math.abs(v) / max * 100;
      if (ratio >= thresholds[thresholds.length - 1]) return 'icon-highest';
      if (ratio >= thresholds[thresholds.length - 2]) return 'icon-high';
      if (ratio >= thresholds[thresholds.length - 3]) return 'icon-medium';
      if (thresholds.length === 4 && ratio >= thresholds[0]) return 'icon-low';
      return 'icon-lowest';
    });
  }, []);

  const evaluateRule = useCallback((rule: ConditionalRule, value: unknown): boolean => {
    const numValue = Number(value);
    
    switch (rule.condition) {
      case 'between':
        return numValue >= (rule.value1 as number) && numValue <= (rule.value2 as number);
      case 'notBetween':
        return numValue < (rule.value1 as number) || numValue > (rule.value2 as number);
      case 'greater':
        return numValue > (rule.value1 as number);
      case 'less':
        return numValue < (rule.value1 as number);
      case 'equal':
        return numValue === (rule.value1 as number);
      case 'notEqual':
        return numValue !== (rule.value1 as number);
      default:
        return true;
    }
  }, []);

  const formattedData = useMemo(() => {
    if (rules.length === 0 || data.length === 0) return data;

    return data.map(row => {
      const newRow = { ...row };
      const rowStyles: Record<string, { background?: string; color?: string; icon?: string }> = {};
      
      for (const rule of rules) {
        const value = row[rule.column];
        
        if (rule.type === 'duplicate') {
          const colValues = getColumnValues(rule.column);
          const duplicates = colValues.filter((v, i, arr) => arr.indexOf(v) !== i);
          if (duplicates.includes(value as string)) {
            rowStyles[rule.column] = { ...rowStyles[rule.column], background: rule.colors?.[0] || '#fef08a' };
          }
        } else if (rule.type === 'unique') {
          const colValues = getColumnValues(rule.column);
          const isUnique = colValues.filter(v => v === value).length === 1;
          if (isUnique) {
            rowStyles[rule.column] = { ...rowStyles[rule.column], background: rule.colors?.[0] || '#bbf7d0' };
          }
        } else if (rule.type === 'empty') {
          if (value === null || value === undefined || value === '') {
            rowStyles[rule.column] = { ...rowStyles[rule.column], background: rule.colors?.[0] || '#fecaca' };
          }
        } else if (rule.type === 'value' && evaluateRule(rule, value)) {
          if (rule.formatType === 'colorScale' && rule.colors) {
            const colValues = getColumnValues(rule.column);
            const values = colValues.map(Number);
            const colors = applyColorScale(values, rule.colors);
            const strVal = String(value ?? '');
            const idx = colValues.indexOf(strVal);
            rowStyles[rule.column] = { background: colors[idx] || colors[0] };
          } else if (rule.formatType === 'dataBar') {
            rowStyles[rule.column] = { background: `${rule.colors?.[0] || '#3b82f6'}40` };
          } else if (rule.formatType === 'iconSet') {
            rowStyles[rule.column] = { icon: rule.iconSet || 'arrows' };
          }
        }
      }
      
      (newRow as Record<string, unknown>).__styles = rowStyles;
      return newRow;
    });
  }, [data, rules, getColumnValues, applyColorScale, evaluateRule]);

  const addRule = useCallback(() => {
    if (!newRule.column) return;
    
    const rule: ConditionalRule = {
      id: `rule-${Date.now()}`,
      name: newRule.name || `Rule ${rules.length + 1}`,
      type: newRule.type as RuleType,
      column: newRule.column,
      condition: newRule.condition,
      value1: newRule.value1,
      value2: newRule.value2,
      formatType: newRule.formatType as FormatType,
      colors: newRule.colors || ['#22c55e', '#eab308', '#ef4444'],
      iconSet: newRule.iconSet,
      applyTo: 'cell',
    };
    
    setRules(prev => [...prev, rule]);
    setShowAddRule(false);
    setNewRule({ type: 'value', column: columns[0], formatType: 'colorScale', condition: 'between' });
  }, [newRule, rules.length, columns]);

  const removeRule = useCallback((id: string) => {
    setRules(prev => prev.filter(r => r.id !== id));
  }, []);

  const handleApply = useCallback(() => {
    onApply?.(rules, formattedData);
  }, [rules, formattedData, onApply]);

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paintbrush className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Conditional Formatting</h3>
        </div>
        <button
          onClick={() => setShowAddRule(true)}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Add Rule
        </button>
      </div>

      {rules.length === 0 && !showAddRule && (
        <div className="text-center py-8 text-muted-foreground">
          <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No formatting rules applied</p>
          <p className="text-sm">Click "Add Rule" to create conditional formatting</p>
        </div>
      )}

      {rules.length > 0 && (
        <div className="space-y-2">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex items-center justify-between p-3 bg-muted rounded-lg border cursor-pointer transition-colors ${
                activeRule === rule.id ? 'border-primary' : 'border-transparent'
              }`}
              onClick={() => setActiveRule(activeRule === rule.id ? null : rule.id)}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded flex items-center justify-center bg-background">
                  {rule.formatType === 'colorScale' && <Palette className="w-4 h-4" />}
                  {rule.formatType === 'dataBar' && <BarChart3 className="w-4 h-4" />}
                  {rule.formatType === 'iconSet' && <Sparkles className="w-4 h-4" />}
                  {rule.formatType === 'highlight' && <AlertCircle className="w-4 h-4" />}
                </div>
                <div>
                  <div className="font-medium text-sm">{rule.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {rule.column} • {rule.formatType.replace(/([A-Z])/g, ' $1').toLowerCase()}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {rule.formatType === 'colorScale' && rule.colors && (
                  <ColorScalePreview colors={rule.colors} />
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); removeRule(rule.id); }}
                  className="p-1 hover:bg-destructive/10 rounded text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddRule && (
        <div className="border rounded-lg p-4 space-y-4 bg-muted/50">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">New Formatting Rule</h4>
            <button onClick={() => setShowAddRule(false)} className="p-1 hover:bg-muted rounded">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Column</label>
              <select
                value={newRule.column}
                onChange={(e) => setNewRule(prev => ({ ...prev, column: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
              >
                {columns.map(col => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Rule Type</label>
              <select
                value={newRule.type}
                onChange={(e) => setNewRule(prev => ({ ...prev, type: e.target.value as RuleType }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
              >
                <option value="value">Cell Value</option>
                <option value="duplicate">Duplicate Values</option>
                <option value="unique">Unique Values</option>
                <option value="empty">Empty Cells</option>
              </select>
            </div>
          </div>

          {newRule.type === 'value' && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Condition</label>
                  <select
                    value={newRule.condition}
                    onChange={(e) => setNewRule(prev => ({ ...prev, condition: e.target.value as ConditionType }))}
                    className="w-full px-3 py-2 border rounded-lg bg-background"
                  >
                    <option value="between">Between</option>
                    <option value="notBetween">Not Between</option>
                    <option value="greater">Greater Than</option>
                    <option value="less">Less Than</option>
                    <option value="equal">Equal To</option>
                    <option value="notEqual">Not Equal To</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium block mb-1">Value 1</label>
                  <input
                    type="number"
                    value={newRule.value1 || ''}
                    onChange={(e) => setNewRule(prev => ({ ...prev, value1: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border rounded-lg bg-background"
                    placeholder="Min"
                  />
                </div>

                {(newRule.condition === 'between' || newRule.condition === 'notBetween') && (
                  <div>
                    <label className="text-sm font-medium block mb-1">Value 2</label>
                    <input
                      type="number"
                      value={newRule.value2 || ''}
                      onChange={(e) => setNewRule(prev => ({ ...prev, value2: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border rounded-lg bg-background"
                      placeholder="Max"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">Format Type</label>
                <div className="flex gap-2">
                  {(['colorScale', 'dataBar', 'iconSet', 'highlight'] as FormatType[]).map(type => (
                    <button
                      key={type}
                      onClick={() => setNewRule(prev => ({ ...prev, formatType: type }))}
                      className={`flex-1 px-3 py-2 rounded-lg border text-sm transition-colors ${
                        newRule.formatType === type 
                          ? 'border-primary bg-primary/10 text-primary' 
                          : 'border-border hover:bg-muted'
                      }`}
                    >
                      {type === 'colorScale' && <Palette className="w-4 h-4 mx-auto mb-1" />}
                      {type === 'dataBar' && <BarChart3 className="w-4 h-4 mx-auto mb-1" />}
                      {type === 'iconSet' && <Sparkles className="w-4 h-4 mx-auto mb-1" />}
                      {type === 'highlight' && <AlertCircle className="w-4 h-4 mx-auto mb-1" />}
                      {type.replace(/([A-Z])/g, ' $1')}
                    </button>
                  ))}
                </div>
              </div>

              {newRule.formatType === 'colorScale' && (
                <div>
                  <label className="text-sm font-medium block mb-2">Color Scale</label>
                  <div className="space-y-2">
                    {presetColorScales.map((preset, i) => (
                      <button
                        key={preset.name}
                        onClick={() => setNewRule(prev => ({ ...prev, colors: preset.colors }))}
                        className={`w-full flex items-center gap-3 p-2 rounded border ${
                          JSON.stringify(newRule.colors) === JSON.stringify(preset.colors)
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        <ColorScalePreview colors={preset.colors} />
                        <span className="text-sm">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {newRule.formatType === 'dataBar' && (
                <div>
                  <label className="text-sm font-medium block mb-2">Data Bar Color</label>
                  <ColorPicker
                    color={newRule.colors?.[0] || '#3b82f6'}
                    onChange={(c) => setNewRule(prev => ({ ...prev, colors: [c] }))}
                  />
                </div>
              )}

              {newRule.formatType === 'iconSet' && (
                <div>
                  <label className="text-sm font-medium block mb-2">Icon Set</label>
                  <div className="grid grid-cols-2 gap-2">
                    {presetIcons.map(preset => (
                      <button
                        key={preset.name}
                        onClick={() => setNewRule(prev => ({ ...prev, iconSet: preset.set }))}
                        className={`p-2 rounded border text-sm ${
                          newRule.iconSet === preset.set
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 mx-auto mb-1" />
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {newRule.formatType === 'highlight' && (
                <div>
                  <label className="text-sm font-medium block mb-2">Highlight Color</label>
                  <ColorPicker
                    color={newRule.colors?.[0] || '#fef08a'}
                    onChange={(c) => setNewRule(prev => ({ ...prev, colors: [c] }))}
                  />
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowAddRule(false)}
              className="px-4 py-2 text-sm border rounded-lg hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={addRule}
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
            >
              Add Rule
            </button>
          </div>
        </div>
      )}

      {rules.length > 0 && (
        <button
          onClick={handleApply}
          className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Apply Formatting
        </button>
      )}
    </div>
  );
});
