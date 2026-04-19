import html2canvas from 'html2canvas';
import type { SummaryStats, QualityReport, CorrelationMatrix } from '@/types/analytics.types';
import type { ChartData } from './chartExporter';

export interface PDFReportOptions {
  title: string;
  subtitle?: string;
  author?: string;
  includeSummary?: boolean;
  includeQuality?: boolean;
  includeCorrelations?: boolean;
  includeCharts?: boolean;
  chartSelectors?: string[];
}

function formatTimestamp(): string {
  const now = new Date();
  return now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function addPageBreaks(container: HTMLElement) {
  const pageHeight = 1122;
  const pageMargin = 56;
  const contentHeight = pageHeight - pageMargin * 2;
  let currentY = 0;
  let currentPage = 0;

  const children = Array.from(container.children);
  children.forEach((child) => {
    const rect = child.getBoundingClientRect();
    const height = rect.height;

    if (currentY + height > contentHeight) {
      currentPage++;
      currentY = 0;
    }

    if (currentY > 0) {
      currentY += 20;
    }
    currentY += height;
  });
}

export async function captureChartAsImage(selector: string): Promise<string | null> {
  const element = document.querySelector(selector);
  if (!element) return null;

  try {
    const canvas = await html2canvas(element as HTMLElement, {
      backgroundColor: '#1e293b',
      scale: 2,
      logging: false,
      useCORS: true,
    });
    return canvas.toDataURL('image/png', 1.0);
  } catch (err) {
    console.error('Failed to capture chart:', err);
    return null;
  }
}

export async function captureAllCharts(selectors: string[]): Promise<Map<string, string>> {
  const chartImages = new Map<string, string>();

  for (const selector of selectors) {
    const image = await captureChartAsImage(selector);
    if (image) {
      chartImages.set(selector, image);
    }
  }

  return chartImages;
}

function generateHTMLReport(
  title: string,
  subtitle: string | undefined,
  summaryStats: SummaryStats | null,
  qualityReport: QualityReport | null,
  correlationMatrix: CorrelationMatrix | null,
  chartImages: Map<string, string>,
  options: PDFReportOptions
): string {
  const timestamp = formatTimestamp();
  const summaryRows = summaryStats
    ? `
    <div class="metric-card">
      <div class="metric">
        <div class="metric-value">${summaryStats.totalRows.toLocaleString()}</div>
        <div class="metric-label">Total Rows</div>
      </div>
      <div class="metric">
        <div class="metric-value">${summaryStats.totalColumns}</div>
        <div class="metric-label">Columns</div>
      </div>
      <div class="metric">
        <div class="metric-value">${summaryStats.numericColumnsCount}</div>
        <div class="metric-label">Numeric</div>
      </div>
      <div class="metric">
        <div class="metric-value">${summaryStats.textColumnsCount}</div>
        <div class="metric-label">Text</div>
      </div>
      <div class="metric">
        <div class="metric-value">${summaryStats.nullPercentage.toFixed(1)}%</div>
        <div class="metric-label">Nulls</div>
      </div>
      <div class="metric">
        <div class="metric-value">${summaryStats.duplicateRowCount.toLocaleString()}</div>
        <div class="metric-label">Duplicates</div>
      </div>
    </div>
    <table class="stats-table">
      <tr><td>Estimated Memory</td><td>${summaryStats.estimatedMemoryMB.toFixed(2)} MB</td></tr>
      <tr><td>Unique Values</td><td>${summaryStats.totalUniqueValues.toLocaleString()}</td></tr>
      <tr><td>Date Columns</td><td>${summaryStats.dateColumnsCount}</td></tr>
      <tr><td>Boolean Columns</td><td>${summaryStats.booleanColumnsCount}</td></tr>
      <tr><td>Total Null Values</td><td>${summaryStats.totalNullValues.toLocaleString()}</td></tr>
    </table>`
    : '<p class="no-data">No summary data available</p>';

  const qualityRows = qualityReport
    ? qualityReport.checks
        .map(
          (check) => `
      <tr class="${check.passed ? 'pass' : 'fail'}">
        <td><span class="status-badge ${check.passed ? 'pass' : 'fail'}">${check.passed ? 'PASS' : 'FAIL'}</span></td>
        <td>${check.name}</td>
        <td class="severity">${check.severity}</td>
        <td>${check.message}</td>
      </tr>`
        )
        .join('')
    : '';

  const correlationHTML =
    correlationMatrix && correlationMatrix.matrix.length > 0
      ? `
    <table class="correlation-table">
      <tr><th></th>${correlationMatrix.columns.map((c) => `<th>${c}</th>`).join('')}</tr>
      ${correlationMatrix.matrix
        .map(
          (row, i) => `
        <tr>
          <th>${correlationMatrix.columns[i]}</th>
          ${row.map((v) => {
            const intensity = Math.abs(v);
            const color = v > 0
              ? `rgba(34, 197, 94, ${intensity})`
              : `rgba(239, 68, 68, ${intensity})`;
            return `<td style="background: ${color}">${v.toFixed(3)}</td>`;
          }).join('')}
        </tr>`
        )
        .join('')}
    </table>`
      : '<p class="no-data">No correlation data available</p>';

  const chartsHTML = Array.from(chartImages.entries())
    .map(
      ([selector, image]) => `
    <div class="chart-section">
      <h3>Chart</h3>
      <img src="${image}" alt="Chart" class="chart-image" />
    </div>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      padding: 40px;
      line-height: 1.6;
    }
    
    .page {
      max-width: 800px;
      margin: 0 auto;
      background: #1e293b;
      border-radius: 12px;
      padding: 40px;
      margin-bottom: 30px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
    }
    
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 30px;
      border-bottom: 2px solid #334155;
    }
    
    h1 {
      font-size: 28px;
      font-weight: 700;
      color: #f8fafc;
      margin-bottom: 8px;
    }
    
    .subtitle {
      font-size: 14px;
      color: #94a3b8;
    }
    
    .timestamp {
      font-size: 12px;
      color: #64748b;
      margin-top: 16px;
    }
    
    .section {
      margin-bottom: 30px;
    }
    
    h2 {
      font-size: 18px;
      font-weight: 600;
      color: #f1f5f9;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    h2::before {
      content: '';
      display: inline-block;
      width: 4px;
      height: 20px;
      background: linear-gradient(180deg, #3b82f6, #8b5cf6);
      border-radius: 2px;
    }
    
    .metric-card {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    
    .metric {
      background: linear-gradient(135deg, #334155, #1e293b);
      padding: 16px 12px;
      border-radius: 8px;
      text-align: center;
      border: 1px solid #475569;
    }
    
    .metric-value {
      font-size: 20px;
      font-weight: 700;
      color: #3b82f6;
      margin-bottom: 4px;
    }
    
    .metric-label {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stats-table {
      width: 100%;
      border-collapse: collapse;
      background: #0f172a;
      border-radius: 8px;
      overflow: hidden;
    }
    
    .stats-table td {
      padding: 10px 16px;
      border-bottom: 1px solid #334155;
    }
    
    .stats-table td:first-child {
      color: #94a3b8;
      font-weight: 500;
    }
    
    .stats-table td:last-child {
      text-align: right;
      color: #e2e8f0;
      font-family: monospace;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      background: #0f172a;
      border-radius: 8px;
      overflow: hidden;
    }
    
    th, td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid #334155;
    }
    
    th {
      background: #334155;
      font-weight: 600;
      color: #e2e8f0;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    td {
      font-size: 13px;
      color: #cbd5e1;
    }
    
    tr:hover td {
      background: #1e293b;
    }
    
    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
    }
    
    .status-badge.pass {
      background: rgba(34, 197, 94, 0.2);
      color: #22c55e;
    }
    
    .status-badge.fail {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }
    
    .severity {
      text-transform: capitalize;
    }
    
    .correlation-table th,
    .correlation-table td {
      text-align: center;
      padding: 8px;
      font-size: 11px;
    }
    
    .correlation-table td:first-child {
      background: #334155;
      font-weight: 500;
    }
    
    .correlation-table th {
      font-size: 10px;
      writing-mode: vertical-rl;
      text-orientation: mixed;
      padding: 8px 4px;
    }
    
    .chart-section {
      margin: 20px 0;
    }
    
    .chart-section h3 {
      font-size: 14px;
      color: #94a3b8;
      margin-bottom: 12px;
    }
    
    .chart-image {
      width: 100%;
      border-radius: 8px;
      border: 1px solid #334155;
    }
    
    .no-data {
      color: #64748b;
      font-style: italic;
      padding: 20px;
      text-align: center;
      background: #0f172a;
      border-radius: 8px;
    }
    
    .footer {
      text-align: center;
      padding-top: 20px;
      margin-top: 30px;
      border-top: 1px solid #334155;
      color: #64748b;
      font-size: 12px;
    }
    
    .generated-by {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
      color: #3b82f6;
      font-weight: 500;
    }
    
    @media print {
      body { background: #1e293b; padding: 0; }
      .page { box-shadow: none; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <h1>${title}</h1>
      ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
      <div class="timestamp">Generated on ${timestamp}</div>
    </div>
    
    ${
      options.includeSummary !== false && summaryStats
        ? `
    <div class="section">
      <h2>Summary Statistics</h2>
      ${summaryRows}
    </div>
    `
        : ''
    }
    
    ${
      options.includeQuality !== false && qualityReport && qualityRows
        ? `
    <div class="section">
      <h2>Data Quality Report</h2>
      <table>
        <thead>
          <tr>
            <th style="width: 80px;">Status</th>
            <th>Check</th>
            <th style="width: 100px;">Severity</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>
          ${qualityRows}
        </tbody>
      </table>
    </div>
    `
        : ''
    }
    
    ${
      options.includeCorrelations !== false && correlationMatrix
        ? `
    <div class="section">
      <h2>Correlation Matrix</h2>
      ${correlationHTML}
    </div>
    `
        : ''
    }
    
    ${
      options.includeCharts !== false && chartImages.size > 0
        ? `
    <div class="section">
      <h2>Visualizations</h2>
      ${chartsHTML}
    </div>
    `
        : ''
    }
    
    <div class="footer">
      <div>Report generated by DataInsight Analytics Tool</div>
      <div class="generated-by">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
        DIAT - DataInsight Analytics Tool
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function generatePDFReport(
  title: string,
  summaryStats: SummaryStats | null,
  qualityReport: QualityReport | null,
  correlationMatrix: CorrelationMatrix | null,
  chartImages: Map<string, string>,
  options: PDFReportOptions
): Promise<Blob> {
  const html = generateHTMLReport(
    title,
    options.subtitle,
    summaryStats,
    qualityReport,
    correlationMatrix,
    chartImages,
    options
  );

  const container = document.createElement('div');
  container.innerHTML = html;
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '800px';
  container.style.background = '#1e293b';
  container.style.zIndex = '-1';
  document.body.appendChild(container);

  try {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const canvas = await html2canvas(container, {
      backgroundColor: '#1e293b',
      scale: 2,
      logging: false,
      useCORS: true,
      scrollY: 0,
      windowHeight: container.scrollHeight,
      height: container.scrollHeight + 100,
    });

    const imgWidth = 595.28;
    const pageHeight = 841.89;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;

    const jspdf = (window as any).jspdf;
    let pdf: any;
    
    if (jspdf) {
      pdf = new jspdf({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
    } else {
      pdf = createPDFFallback();
    }

    let position = 0;

    pdf.addImage(
      canvas.toDataURL('image/jpeg', 0.95),
      'JPEG',
      0,
      position,
      imgWidth,
      imgHeight
    );
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.95),
        'JPEG',
        0,
        position,
        imgWidth,
        imgHeight
      );
      heightLeft -= pageHeight;
    }

    document.body.removeChild(container);
    return pdf.output('blob');
  } catch (err) {
    document.body.removeChild(container);
    throw err;
  }
}

function createPDFFallback(): any {
  const pages: string[] = [];
  let currentPage = '';

  return {
    addPage: () => {
      if (currentPage) pages.push(currentPage);
      currentPage = '';
    },
    addImage: (dataUrl: string, _type: string, x: number, y: number, w: number, h: number) => {
      currentPage += `<img src="${dataUrl}" style="position:absolute;left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm;" />`;
    },
    output: (type: string) => {
      if (type === 'blob') {
        const content = pages.join('') + currentPage;
        const blob = new Blob([content], { type: 'text/html' });
        return blob;
      }
      return pages;
    },
    save: (filename: string) => {
      const blob = this.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },
  };
}

export async function exportToPDF(
  title: string,
  summaryStats: SummaryStats | null,
  qualityReport: QualityReport | null,
  correlationMatrix: CorrelationMatrix | null,
  chartSelectors: string[],
  options: PDFReportOptions
): Promise<void> {
  const chartImages = await captureAllCharts(chartSelectors);

  const pdfBlob = await generatePDFReport(
    title,
    summaryStats,
    qualityReport,
    correlationMatrix,
    chartImages,
    options
  );

  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
