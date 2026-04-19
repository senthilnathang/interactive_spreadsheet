import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown,
  Filter,
  Calculator,
  Group,
  Columns,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { useDataModel } from '@/context/DataModelContext';
import { DataTransformer, Transformation, TransformationType, createTransformation } from '@/lib/dataTransformer';
import type { FilterConfig, SortConfig, GroupByConfig, AggregateConfig, DeriveConfig, RenameConfig } from '@/lib/dataTransformer';

const transformationIcons: Record<TransformationType, React.ReactNode> = {
  filter: <Filter className="w-4 h-4" />,
  sort: <ArrowUpDown className="w-4 h-4" />,
  aggregate: <Calculator className="w-4 h-4" />,
  groupBy: <Group className="w-4 h-4" />,
  pivot: <Columns className="w-4 h-4" />,
  join: <Plus className="w-4 h-4" />,
  union: <Plus className="w-4 h-4" />,
  select: <Columns className="w-4 h-4" />,
  rename: <RefreshCw className="w-4 h-4" />,
  cast: <Calculator className="w-4 h-4" />,
  derive: <Calculator className="w-4 h-4" />,
  pivot_wider: <Columns className="w-4 h-4" />,
  pivot_longer: <ArrowUpDown className="w-4 h-4" />,
};

export function TransformationsPanel() {
  const { dataModel } = useDataModel();
  const [transformations, setTransformations] = useState<Transformation[]>([]);
  const [previewData, setPreviewData] = useState<Record<string, unknown>[] | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const columns = dataModel?.columns || [];

  const applyTransformations = () => {
    if (!dataModel) return;

    const transformer = new DataTransformer(dataModel.data, dataModel.columns);
    const result = transformer.transform(transformations);
    setPreviewData(result.data);
  };

  const addTransformation = (type: TransformationType) => {
    let config: Record<string, unknown>;

    switch (type) {
      case 'filter':
        config = { column: columns[0]?.name || '', operator: 'eq', value: '' };
        break;
      case 'sort':
        config = { column: columns[0]?.name || '', direction: 'asc' };
        break;
      case 'derive':
        config = { name: 'new_column', expression: '' };
        break;
      case 'rename':
        config = { column: columns[0]?.name || '', newName: '' };
        break;
      case 'groupBy':
        config = { groupBy: [columns[0]?.name || ''], aggregations: [] };
        break;
      default:
        config = {};
    }

    setTransformations([...transformations, createTransformation(type, config)]);
    setShowAddMenu(false);
  };

  const updateTransformation = (index: number, config: Record<string, unknown>) => {
    setTransformations(transformations.map((t, i) => 
      i === index ? { ...t, config } : t
    ));
  };

  const removeTransformation = (index: number) => {
    setTransformations(transformations.filter((_, i) => i !== index));
    setPreviewData(null);
  };

  const moveTransformation = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= transformations.length) return;

    const newTransformations = [...transformations];
    [newTransformations[index], newTransformations[newIndex]] = [newTransformations[newIndex], newTransformations[index]];
    setTransformations(newTransformations);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newTransformations = [...transformations];
    const [removed] = newTransformations.splice(draggedIndex, 1);
    newTransformations.splice(index, 0, removed);
    setTransformations(newTransformations);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const resetTransformations = () => {
    setTransformations([]);
    setPreviewData(null);
  };

  if (!dataModel) {
    return (
      <div className="p-6 text-center text-slate-400">
        No data loaded. Please select a data source first.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-800">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-slate-200">Data Transformations</h3>
          <span className="text-sm text-slate-400">
            {dataModel.rowCount.toLocaleString()} rows, {columns.length} columns
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Step
            </button>
            {showAddMenu && (
              <div className="absolute right-0 top-full mt-2 z-10 bg-slate-800 border border-slate-700 rounded-xl shadow-xl min-w-[200px] overflow-hidden">
                {(['filter', 'sort', 'derive', 'rename', 'groupBy'] as TransformationType[]).map(type => (
                  <button
                    key={type}
                    onClick={() => addTransformation(type)}
                    className="flex items-center gap-3 w-full px-4 py-3 text-slate-200 hover:bg-slate-700 transition-colors"
                  >
                    {transformationIcons[type]}
                    <span className="capitalize">{type.replace(/([A-Z])/g, ' $1').trim()}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={applyTransformations}
            className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-500 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Apply
          </button>
          {transformations.length > 0 && (
            <button
              onClick={resetTransformations}
              className="px-3 py-2 text-slate-400 hover:text-slate-200 transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {transformations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <RefreshCw className="w-12 h-12 mb-4 opacity-30" />
            <p className="mb-2">No transformations applied</p>
            <p className="text-sm">Click "Add Step" to start building your pipeline</p>
          </div>
        ) : (
          <div className="p-4 space-y-2">
            {transformations.map((transformation, index) => (
              <div
                key={transformation.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 p-4 bg-slate-800 border border-slate-700 rounded-xl ${
                  draggedIndex === index ? 'opacity-50' : ''
                }`}
              >
                <div className="cursor-grab text-slate-500 hover:text-slate-300">
                  <GripVertical className="w-5 h-5" />
                </div>
                
                <div className="flex items-center gap-2">
                  {index > 0 && (
                    <button
                      onClick={() => moveTransformation(index, 'up')}
                      className="p-1 hover:bg-slate-700 rounded transition-colors"
                    >
                      <ArrowUp className="w-4 h-4 text-slate-400" />
                    </button>
                  )}
                  {index < transformations.length - 1 && (
                    <button
                      onClick={() => moveTransformation(index, 'down')}
                      className="p-1 hover:bg-slate-700 rounded transition-colors"
                    >
                      <ArrowDown className="w-4 h-4 text-slate-400" />
                    </button>
                  )}
                </div>

                <div className="p-2 bg-primary/20 rounded-lg text-primary">
                  {transformationIcons[transformation.type]}
                </div>

                <div className="flex-1">
                  <h4 className="font-medium text-slate-200 capitalize">
                    {transformation.type.replace(/([A-Z])/g, ' $1').trim()}
                  </h4>
                  <p className="text-sm text-slate-400">
                    {renderTransformationSummary(transformation, columns)}
                  </p>
                </div>

                <button
                  onClick={() => removeTransformation(index)}
                  className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {previewData && (
        <div className="border-t border-slate-700">
          <div className="px-4 py-2 bg-slate-800 border-b border-slate-700">
            <h4 className="font-medium text-slate-200">
              Preview ({previewData.length.toLocaleString()} rows)
            </h4>
          </div>
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-700 sticky top-0">
                <tr>
                  {Object.keys(previewData[0] || {}).map(col => (
                    <th key={col} className="px-4 py-2 text-left font-medium text-slate-300">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewData.slice(0, 100).map((row, idx) => (
                  <tr key={idx} className="border-t border-slate-700/50">
                    {Object.values(row).map((val, vidx) => (
                      <td key={vidx} className="px-4 py-2 text-slate-400">
                        {val === null ? (
                          <span className="text-slate-600 italic">null</span>
                        ) : typeof val === 'object' ? (
                          JSON.stringify(val)
                        ) : (
                          String(val)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function renderTransformationSummary(
  transformation: Transformation,
  _columns: { name: string }[]
): string {
  const { config } = transformation;

  switch (transformation.type) {
    case 'filter':
      return `${config.column || ''} ${config.operator || 'eq'} ${config.value || ''}`;
    case 'sort':
      return `${config.column || ''} ${config.direction || 'asc'}`;
    case 'derive':
      return `${config.name || 'new_column'} = ${config.expression || ''}`;
    case 'rename':
      return `${config.column || ''} → ${config.newName || ''}`;
    case 'groupBy':
      return `Group by ${(config.groupBy as string[] || []).join(', ')}`;
    default:
      return '';
  }
}
