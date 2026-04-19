import { useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Info,
  XCircle,
  Database,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import type { QualityCheck } from '@/types/analytics.types';

function QualityGauge({ score }: { score: number }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const getColor = (s: number) => {
    if (s >= 80) return '#22c55e';
    if (s >= 60) return '#eab308';
    if (s >= 40) return '#f97316';
    return '#ef4444';
  };

  const getLabel = (s: number) => {
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Fair';
    return 'Poor';
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width="180" height="180" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-muted"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={getColor(score)}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 90 90)"
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold" style={{ color: getColor(score) }}>
            {score}
          </span>
          <span className="text-sm text-muted-foreground">/100</span>
        </div>
      </div>
      <div className="mt-2 text-lg font-semibold" style={{ color: getColor(score) }}>
        {getLabel(score)}
      </div>
    </div>
  );
}

function CheckItem({ check }: { check: QualityCheck }) {
  const Icon = check.passed
    ? CheckCircle
    : check.severity === 'error'
      ? XCircle
      : check.severity === 'warning'
        ? AlertTriangle
        : Info;

  const colorClass = check.passed
    ? 'text-green-500'
    : check.severity === 'error'
      ? 'text-red-500'
      : check.severity === 'warning'
        ? 'text-yellow-500'
        : 'text-blue-500';

  return (
    <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
      <Icon className={`w-5 h-5 ${colorClass} shrink-0 mt-0.5`} />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm">{check.name}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{check.message}</p>
        {check.details && (
          <p className="text-xs text-muted-foreground mt-1">{check.details}</p>
        )}
      </div>
    </div>
  );
}

export function DataQuality() {
  const { qualityReport, rows, columns } = useAnalytics();

  const issuesBySeverity = useMemo(() => {
    if (!qualityReport) return { errors: [], warnings: [], info: [] };
    return {
      errors: qualityReport.checks.filter((c) => c.severity === 'error'),
      warnings: qualityReport.checks.filter((c) => c.severity === 'warning'),
      info: qualityReport.checks.filter((c) => c.severity === 'info'),
    };
  }, [qualityReport]);

  if (!qualityReport) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
        <h2 className="text-xl font-semibold mb-2">No Quality Data</h2>
        <p className="text-center">Load a file to view quality report</p>
      </div>
    );
  }

  const { overallScore, missingDataReport, constantColumns, mixedTypeColumns, suspiciousColumns } =
    qualityReport;

  return (
    <div className="flex flex-col h-full p-6 overflow-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Data Quality Report</h2>
        <p className="text-muted-foreground">
          Automated quality checks and issue detection for your dataset
        </p>
      </div>

      <div className="grid grid-cols-4 gap-6 mb-6">
        <div className="col-span-1 flex justify-center">
          <QualityGauge score={overallScore} />
        </div>

        <div className="col-span-3 grid grid-cols-2 gap-4">
          <div className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-5 h-5 text-primary" />
              <h3 className="font-semibold">Dataset Info</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Rows</span>
                <span className="font-medium">{rows.length.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Columns</span>
                <span className="font-medium">{columns.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Cells</span>
                <span className="font-medium">
                  {(rows.length * columns.length).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              <h3 className="font-semibold">Issues Summary</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Errors</span>
                <span className="font-medium text-red-500">{issuesBySeverity.errors.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Warnings</span>
                <span className="font-medium text-yellow-500">
                  {issuesBySeverity.warnings.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Info</span>
                <span className="font-medium text-blue-500">{issuesBySeverity.info.length}</span>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <h3 className="font-semibold mb-3">Missing Data Impact</h3>
            <div className="space-y-2">
              {missingDataReport
                .filter((r) => r.severity !== 'none')
                .slice(0, 4)
                .map((report) => (
                  <div key={report.column} className="flex justify-between items-center">
                    <span className="text-sm truncate max-w-[150px]">{report.column}</span>
                    <span
                      className={`text-sm font-medium ${
                        report.severity === 'critical'
                          ? 'text-red-500'
                          : report.severity === 'high'
                            ? 'text-orange-500'
                            : 'text-yellow-500'
                      }`}
                    >
                      {report.missingPercentage.toFixed(1)}%
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <h3 className="font-semibold mb-3">Column Issues</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Constant Columns</span>
                <span className="font-medium text-yellow-500">{constantColumns.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mixed Types</span>
                <span className="font-medium text-yellow-500">{mixedTypeColumns.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Suspicious</span>
                <span className="font-medium text-orange-500">{suspiciousColumns.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {issuesBySeverity.errors.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-500" />
            Errors ({issuesBySeverity.errors.length})
          </h3>
          <div className="space-y-2">
            {issuesBySeverity.errors.map((check, i) => (
              <CheckItem key={i} check={check} />
            ))}
          </div>
        </div>
      )}

      {issuesBySeverity.warnings.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            Warnings ({issuesBySeverity.warnings.length})
          </h3>
          <div className="space-y-2">
            {issuesBySeverity.warnings.map((check, i) => (
              <CheckItem key={i} check={check} />
            ))}
          </div>
        </div>
      )}

      {issuesBySeverity.info.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Info className="w-5 h-5 text-blue-500" />
            Information ({issuesBySeverity.info.length})
          </h3>
          <div className="space-y-2">
            {issuesBySeverity.info.map((check, i) => (
              <CheckItem key={i} check={check} />
            ))}
          </div>
        </div>
      )}

      {issuesBySeverity.errors.length === 0 &&
        issuesBySeverity.warnings.length === 0 &&
        issuesBySeverity.info.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
            <h3 className="text-xl font-semibold mb-2">All Checks Passed!</h3>
            <p>No quality issues detected in your dataset.</p>
          </div>
        )}
    </div>
  );
}
