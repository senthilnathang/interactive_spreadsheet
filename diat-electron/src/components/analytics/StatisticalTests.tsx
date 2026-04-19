import React, { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Beaker,
  TrendingUp,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  BarChart2,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import {
  tTest,
  anova,
  chiSquareTest,
  correlationTest,
  normalityTest,
  detectOutliersIQR,
  detectOutliersZScore,
  quartiles,
  mean,
  stddev,
} from '@/lib/statisticalTests';

type TestType = 'correlation' | 'ttest' | 'anova' | 'normality' | 'chi-square' | 'outliers';

interface TestResult {
  type: TestType;
  title: string;
  status: 'significant' | 'not-significant' | 'info';
  interpretation: string;
  details: Record<string, string | number>;
  chartData?: Record<string, unknown>;
}

export function StatisticalTests() {
  const { rows, summaryStats, columnStats } = useAnalytics();
  const [selectedTest, setSelectedTest] = useState<TestType>('correlation');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [numericColumns, setNumericColumns] = useState<string[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (summaryStats) {
      const cols = Object.keys(columnStats)
        .filter(col => columnStats[col].type === 'numeric');
      setNumericColumns(cols);
      if (cols.length > 0 && selectedColumns.length === 0) {
        setSelectedColumns([cols[0]]);
      }
    }
  }, [summaryStats, columnStats, selectedColumns.length]);

  const getColumnData = (col: string): number[] => {
    return rows.map(r => {
      const v = r[col];
      return v === null || v === undefined || v === '' ? NaN : Number(v);
    }).filter(v => !isNaN(v));
  };

  const runTests = () => {
    if (selectedColumns.length === 0) return;
    setIsRunning(true);
    const newResults: TestResult[] = [];

    if (selectedTest === 'correlation' && selectedColumns.length >= 2) {
      const x = getColumnData(selectedColumns[0]);
      const y = getColumnData(selectedColumns[1]);
      if (x.length > 0 && y.length > 0 && x.length === y.length) {
        const result = correlationTest(x, y);
        newResults.push({
          type: 'correlation',
          title: 'Correlation Test',
          status: result.significant ? 'significant' : 'not-significant',
          interpretation: result.interpretation,
          details: {
            'Correlation (r)': result.correlation.toFixed(4),
            'P-Value': result.pValue.toFixed(4),
            '95% CI Lower': result.confidenceInterval[0].toFixed(4),
            '95% CI Upper': result.confidenceInterval[1].toFixed(4),
            Strength: Math.abs(result.correlation) < 0.3 ? 'Weak' : Math.abs(result.correlation) < 0.7 ? 'Moderate' : 'Strong',
          },
          chartData: {
            series: [{
              type: 'scatter',
              data: x.map((xi, i) => [xi, y[i]]),
              symbolSize: 8,
              itemStyle: { opacity: 0.7 },
            }],
            xAxis: { type: 'value', name: selectedColumns[0] },
            yAxis: { type: 'value', name: selectedColumns[1] },
            tooltip: { trigger: 'item' },
          },
        });
      }
    }

    if (selectedTest === 'ttest' && selectedColumns.length >= 2) {
      const sample1 = getColumnData(selectedColumns[0]);
      const sample2 = getColumnData(selectedColumns[1]);
      if (sample1.length > 0 && sample2.length > 0) {
        const result = tTest(sample1, sample2);
        newResults.push({
          type: 'ttest',
          title: 'Independent Samples T-Test',
          status: result.significant ? 'significant' : 'not-significant',
          interpretation: result.interpretation,
          details: {
            'T-Statistic': result.statistic.toFixed(4),
            'P-Value': result.pValue.toFixed(4),
            'Degrees of Freedom': result.degreesOfFreedom,
            'Mean (Group 1)': mean(sample1).toFixed(4),
            'Mean (Group 2)': mean(sample2).toFixed(4),
          },
        });
      }
    }

    if (selectedTest === 'anova' && selectedColumns.length >= 2) {
      const groups = selectedColumns.map(col => ({
        name: col,
        values: getColumnData(col).slice(0, 50),
      }));
      const result = anova(groups);
      newResults.push({
        type: 'anova',
        title: 'One-Way ANOVA',
        status: result.significant ? 'significant' : 'not-significant',
        interpretation: result.interpretation,
        details: {
          'F-Statistic': result.fStatistic.toFixed(4),
          'P-Value': result.pValue.toFixed(4),
          'DF Between': result.degreesOfFreedomBetween,
          'DF Within': result.degreesOfFreedomWithin,
          'Groups Tested': result.groupMeans.length,
        },
        chartData: {
          series: [{
            type: 'bar',
            data: result.groupMeans.map(g => ({ value: g.mean, name: g.group })),
            label: { show: true, position: 'top' },
          }],
          xAxis: { type: 'category', data: result.groupMeans.map(g => g.group.length > 10 ? g.group.slice(0, 10) + '...' : g.group), axisLabel: { rotate: 30 } },
          yAxis: { type: 'value', name: 'Mean' },
        },
      });
    }

    if (selectedTest === 'normality' && selectedColumns.length >= 1) {
      const values = getColumnData(selectedColumns[0]);
      if (values.length >= 3) {
        const result = normalityTest(values);
        newResults.push({
          type: 'normality',
          title: 'Shapiro-Wilk Normality Test',
          status: result.normal ? 'info' : 'not-significant',
          interpretation: result.normal ? 'Data appears normally distributed (p > 0.05)' : 'Data is NOT normally distributed (p <= 0.05)',
          details: {
            'W-Statistic': result.statistic.toFixed(4),
            'P-Value': result.pValue.toFixed(4),
            Conclusion: result.normal ? 'Normal' : 'Non-normal',
            'Sample Size': values.length,
          },
        });
      }
    }

    if (selectedTest === 'chi-square' && selectedColumns.length >= 2) {
      const x = getColumnData(selectedColumns[0]);
      const y = getColumnData(selectedColumns[1]);
      if (x.length > 0 && y.length > 0) {
        const minLen = Math.min(x.length, y.length, 10);
        const observed: number[][] = [
          x.slice(0, minLen).map(v => Math.round(v)),
          y.slice(0, minLen).map(v => Math.round(v)),
        ];
        const result = chiSquareTest(observed);
        newResults.push({
          type: 'chi-square',
          title: 'Chi-Square Test',
          status: result.significant ? 'significant' : 'not-significant',
          interpretation: result.interpretation,
          details: {
            'Chi-Square': result.statistic.toFixed(4),
            'P-Value': result.pValue.toFixed(4),
            'Degrees of Freedom': result.degreesOfFreedom,
          },
        });
      }
    }

    if (selectedTest === 'outliers' && selectedColumns.length >= 1) {
      const values = getColumnData(selectedColumns[0]);
      if (values.length > 0) {
        const iqrResult = detectOutliersIQR(values);
        const zResult = detectOutliersZScore(values);
        const q = quartiles(values);
        newResults.push({
          type: 'outliers',
          title: 'Outlier Detection',
          status: iqrResult.outliers.length > 0 || zResult.outliers.length > 0 ? 'info' : 'not-significant',
          interpretation: `Found ${iqrResult.outliers.length} outliers (IQR) and ${zResult.outliers.length} outliers (Z-score)`,
          details: {
            'Q1 (25%)': q.q1.toFixed(4),
            'Median (Q2)': q.q2.toFixed(4),
            'Q3 (75%)': q.q3.toFixed(4),
            IQR: q.iqr.toFixed(4),
            'IQR Outliers': iqrResult.outliers.length,
            'Z-Score Outliers': zResult.outliers.length,
          },
          chartData: {
            series: [{
              type: 'boxplot',
              data: [[q.q1, q.q2 - (q.q3 - q.q1) * 1.5, q.q2, q.q3, q.q3 + (q.q3 - q.q1) * 1.5]],
              itemStyle: { color: '#3b82f6' },
            }],
            yAxis: { type: 'value', name: selectedColumns[0] },
            xAxis: { type: 'category', data: [selectedColumns[0]] },
          },
        });
      }
    }

    setResults(newResults);
    setIsRunning(false);
  };

  const toggleColumn = (col: string) => {
    setSelectedColumns(prev =>
      prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
    );
  };

  const testOptions: { type: TestType; label: string; icon: React.ReactNode; minCols: number; description: string }[] = [
    { type: 'correlation', label: 'Correlation', icon: <TrendingUp className="w-4 h-4" />, minCols: 2, description: 'Test linear relationship between two numeric columns' },
    { type: 'ttest', label: 'T-Test', icon: <BarChart2 className="w-4 h-4" />, minCols: 2, description: 'Compare means of two groups' },
    { type: 'anova', label: 'ANOVA', icon: <Activity className="w-4 h-4" />, minCols: 2, description: 'Compare means across multiple groups' },
    { type: 'normality', label: 'Normality', icon: <Beaker className="w-4 h-4" />, minCols: 1, description: 'Test if data follows normal distribution' },
    { type: 'chi-square', label: 'Chi-Square', icon: <AlertCircle className="w-4 h-4" />, minCols: 2, description: 'Test association between categorical variables' },
    { type: 'outliers', label: 'Outliers', icon: <AlertCircle className="w-4 h-4" />, minCols: 1, description: 'Detect anomalies using IQR and Z-score' },
  ];

  const StatusIcon = ({ status }: { status: TestResult['status'] }) => {
    if (status === 'significant') return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === 'not-significant') return <XCircle className="w-5 h-5 text-red-500" />;
    return <AlertCircle className="w-5 h-5 text-yellow-500" />;
  };

  const TestCard = ({ result }: { result: TestResult }) => (
    <div className="bg-card border rounded-lg p-4 mb-4">
      <div className="flex items-center gap-2 mb-4">
        <StatusIcon status={result.status} />
        <h3 className="font-semibold">{result.title}</h3>
      </div>
      <p className={`text-sm mb-4 p-2 rounded ${
        result.status === 'significant' ? 'bg-green-500/10 text-green-600' :
        result.status === 'not-significant' ? 'bg-red-500/10 text-red-600' :
        'bg-yellow-500/10 text-yellow-600'
      }`}>
        {result.interpretation}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(result.details).map(([key, value]) => (
          <div key={key} className="bg-muted/50 rounded p-2">
            <p className="text-xs text-muted-foreground">{key}</p>
            <p className="font-medium">{typeof value === 'number' ? value.toLocaleString() : value}</p>
          </div>
        ))}
      </div>
      {result.chartData && (
        <div className="mt-4">
          <ReactECharts option={result.chartData} style={{ height: 250 }} opts={{ renderer: 'canvas' }} />
        </div>
      )}
    </div>
  );

  if (numericColumns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <Beaker className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">No Numeric Data Available</p>
        <p className="text-sm">Load a file with numeric columns to perform statistical tests.</p>
      </div>
    );
  }

  const currentTest = testOptions.find(t => t.type === selectedTest);
  const minCols = currentTest?.minCols || 1;

  return (
    <div className="flex h-full">
      <div className="w-72 border-r bg-card p-4 overflow-auto">
        <h2 className="text-lg font-semibold mb-4">Statistical Tests</h2>
        <div className="space-y-2 mb-6">
          {testOptions.map(opt => (
            <button
              key={opt.type}
              onClick={() => setSelectedTest(opt.type)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selectedTest === opt.type
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="flex items-center gap-2">
                {opt.icon}
                <span className="font-medium">{opt.label}</span>
                <span className="text-xs text-muted-foreground ml-auto">Min: {opt.minCols}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
            </button>
          ))}
        </div>
        <div className="border-t pt-4">
          <h3 className="text-sm font-medium mb-2">Select Columns</h3>
          <p className="text-xs text-muted-foreground mb-2">Min {minCols} column{minCols > 1 ? 's' : ''}</p>
          <div className="space-y-1 max-h-64 overflow-auto">
            {numericColumns.map(col => (
              <label key={col} className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedColumns.includes(col)}
                  onChange={() => toggleColumn(col)}
                  className="rounded"
                />
                <span className="text-sm truncate">{col}</span>
              </label>
            ))}
          </div>
        </div>
        <button
          onClick={runTests}
          disabled={isRunning || selectedColumns.length < minCols}
          className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
          {isRunning ? 'Running...' : 'Run Test'}
        </button>
      </div>
      <div className="flex-1 p-6 overflow-auto">
        {results.length > 0 ? (
          results.map((result, i) => <TestCard key={i} result={result} />)
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Beaker className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg">Select columns and run a test to see results</p>
            <p className="text-sm mt-1">Available: Correlation, T-Test, ANOVA, Normality, Chi-Square, Outliers</p>
          </div>
        )}
      </div>
    </div>
  );
}
