import React, { useState, useEffect, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  GitBranch,
  RefreshCw,
  Circle,
  Layers,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';

interface Point {
  x: number;
  y: number;
  cluster: number;
}

interface Centroid {
  x: number;
  y: number;
  points: number;
}

function kMeans(data: Point[], k: number, maxIterations = 100): { clusters: Point[]; centroids: Centroid[] } {
  if (data.length === 0 || k < 2) return { clusters: data, centroids: [] };

  const actualK = Math.min(k, data.length);
  
  let centroids: Centroid[] = [];
  let currentClusters: Point[] = data.map(p => ({ ...p }));
  
  const step = Math.floor(data.length / actualK);
  for (let i = 0; i < actualK; i++) {
    const idx = Math.min(i * step, data.length - 1);
    centroids.push({ x: data[idx].x, y: data[idx].y, points: 0 });
  }

  for (let iter = 0; iter < maxIterations; iter++) {
    const newCentroids: Centroid[] = centroids.map(c => ({ ...c, points: 0 }));

    currentClusters.forEach(point => {
      let minDist = Infinity;
      let closestCluster = 0;

      centroids.forEach((centroid, i) => {
        const dist = Math.sqrt(
          Math.pow(point.x - centroid.x, 2) + Math.pow(point.y - centroid.y, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          closestCluster = i;
        }
      });

      point.cluster = closestCluster;
      newCentroids[closestCluster].points++;
      newCentroids[closestCluster].x += point.x;
      newCentroids[closestCluster].y += point.y;
    });

    newCentroids.forEach(c => {
      if (c.points > 0) {
        c.x /= c.points;
        c.y /= c.points;
      }
    });

    const converged = centroids.every((c, i) =>
      Math.abs(c.x - newCentroids[i].x) < 0.0001 &&
      Math.abs(c.y - newCentroids[i].y) < 0.0001
    );

    centroids = newCentroids;

    if (converged) break;
  }

  return { clusters: currentClusters, centroids };
}

function calculateSilhouette(clusters: Point[], centroids: Centroid[]): number {
  if (clusters.length < 2 || centroids.length < 2) return 0;

  let totalSilhouette = 0;

  clusters.forEach(point => {
    const clusterPoints = clusters.filter(c => c.cluster === point.cluster);
    const otherCentroids = centroids.filter((_, i) => i !== point.cluster);

    let a = 0;
    clusterPoints.forEach(cp => {
      a += Math.sqrt(Math.pow(point.x - cp.x, 2) + Math.pow(point.y - cp.y, 2));
    });
    a = clusterPoints.length > 1 ? a / (clusterPoints.length - 1) : 0;

    let b = Infinity;
    otherCentroids.forEach(centroid => {
      const clusterPoints = clusters.filter(c => c.cluster === point.cluster);
      let avgDist = 0;
      clusterPoints.forEach(cp => {
        avgDist += Math.sqrt(Math.pow(cp.x - centroid.x, 2) + Math.pow(cp.y - centroid.y, 2));
      });
      avgDist /= clusterPoints.length;
      b = Math.min(b, avgDist);
    });

    const s = b === 0 && a === 0 ? 0 : (b - a) / Math.max(a, b);
    totalSilhouette += s;
  });

  return totalSilhouette / clusters.length;
}

const CLUSTER_COLORS = ['#3b82f6', '#22c55e', '#f97316', '#a855f7', '#ec4899', '#14b8a6', '#eab308', '#6366f1'];

export function DataClustering() {
  const { rows, columnStats } = useAnalytics();
  const [xColumn, setXColumn] = useState<string>('');
  const [yColumn, setYColumn] = useState<string>('');
  const [numericColumns, setNumericColumns] = useState<string[]>([]);
  const [numClusters, setNumClusters] = useState(3);
  const [clusters, setClusters] = useState<Point[]>([]);
  const [centroids, setCentroids] = useState<Centroid[]>([]);
  const [silhouetteScore, setSilhouetteScore] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const cols = Object.keys(columnStats).filter(col => columnStats[col].type === 'numeric');
    setNumericColumns(cols);
    if (cols.length >= 2) {
      setXColumn(cols[0]);
      setYColumn(cols[1]);
    }
  }, [columnStats]);

  const runClustering = () => {
    if (!xColumn || !yColumn || xColumn === yColumn) return;
    setIsRunning(true);

    const xData: number[] = [];
    const yData: number[] = [];

    rows.forEach(r => {
      const xVal = Number(r[xColumn]);
      const yVal = Number(r[yColumn]);
      if (!isNaN(xVal) && !isNaN(yVal)) {
        xData.push(xVal);
        yData.push(yVal);
      }
    });

    const minX = Math.min(...xData);
    const maxX = Math.max(...xData);
    const minY = Math.min(...yData);
    const maxY = Math.max(...yData);

    const normalizedPoints: Point[] = xData.map((x, i) => ({
      x: (x - minX) / (maxX - minX || 1),
      y: (yData[i] - minY) / (maxY - minY || 1),
      cluster: 0,
    }));

    const sampleSize = Math.min(1000, normalizedPoints.length);
    const sampledPoints = normalizedPoints
      .sort(() => Math.random() - 0.5)
      .slice(0, sampleSize);

    const result = kMeans(sampledPoints, numClusters);
    
    const finalPoints = result.clusters.map(p => ({
      x: p.x * (maxX - minX) + minX,
      y: p.y * (maxY - minY) + minY,
      cluster: p.cluster,
    }));

    setClusters(finalPoints);
    setCentroids(result.centroids);
    setSilhouetteScore(calculateSilhouette(finalPoints, result.centroids));
    setIsRunning(false);
  };

  const chartOption = useMemo(() => {
    if (clusters.length === 0) return {};

    const series: object[] = clusters.map((point, i) => ({
      name: `Cluster ${point.cluster}`,
      type: 'scatter',
      data: [[point.x, point.y]],
      symbolSize: 8,
      itemStyle: { color: CLUSTER_COLORS[point.cluster % CLUSTER_COLORS.length] },
    }));

    centroids.forEach((c, i) => {
      series.push({
        name: `Centroid ${i}`,
        type: 'scatter',
        data: [[c.x, c.y]],
        symbolSize: 20,
        symbol: 'circle',
        itemStyle: { color: CLUSTER_COLORS[i % CLUSTER_COLORS.length], borderColor: '#fff', borderWidth: 2 },
        label: { show: true, formatter: `K${i}`, position: 'top', fontSize: 10 },
      });
    });

    return {
      tooltip: { trigger: 'item', formatter: (p: any) => `(${p.data[0].toFixed(2)}, ${p.data[1].toFixed(2)})` },
      legend: { data: [`Cluster 0`, `Centroid 0`].slice(0, numClusters * 2), top: 30 },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value', name: xColumn, scale: true },
      yAxis: { type: 'value', name: yColumn, scale: true },
      series,
    };
  }, [clusters, centroids, numClusters, xColumn, yColumn]);

  const clusterStats = useMemo(() => {
    return centroids.map((c, i) => ({
      cluster: i,
      centroid: `(${c.x.toFixed(2)}, ${c.y.toFixed(2)})`,
      points: c.points,
      percentage: clusters.length > 0 ? ((c.points / clusters.length) * 100).toFixed(1) : '0',
    }));
  }, [centroids, clusters.length]);

  if (numericColumns.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <GitBranch className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">Insufficient Numeric Columns</p>
        <p className="text-sm">Need at least 2 numeric columns for clustering.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="w-72 border-r bg-card p-4 overflow-auto">
        <h2 className="text-lg font-semibold mb-4">Data Clustering</h2>

        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">X Axis</label>
          <select
            value={xColumn}
            onChange={(e) => setXColumn(e.target.value)}
            className="w-full p-2 border rounded-lg bg-background"
          >
            {numericColumns.map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">Y Axis</label>
          <select
            value={yColumn}
            onChange={(e) => setYColumn(e.target.value)}
            className="w-full p-2 border rounded-lg bg-background"
          >
            {numericColumns.filter(c => c !== xColumn).map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">Number of Clusters: {numClusters}</label>
          <input
            type="range"
            min="2"
            max="8"
            value={numClusters}
            onChange={(e) => setNumClusters(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <button
          onClick={runClustering}
          disabled={isRunning || xColumn === yColumn}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
          {isRunning ? 'Running...' : 'Run K-Means'}
        </button>

        {clusters.length > 0 && (
          <div className="mt-4 space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Layers className="w-4 h-4" />
                <span className="font-medium">Silhouette Score</span>
              </div>
              <p className={`text-2xl font-bold ${
                silhouetteScore > 0.5 ? 'text-green-500' :
                silhouetteScore > 0.25 ? 'text-yellow-500' : 'text-red-500'
              }`}>
                {silhouetteScore.toFixed(3)}
              </p>
              <p className="text-xs text-muted-foreground">
                {silhouetteScore > 0.5 ? 'Good clustering' :
                 silhouetteScore > 0.25 ? 'Moderate clustering' : 'Weak clustering'}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium">Cluster Distribution</h3>
              {clusterStats.map(stat => (
                <div key={stat.cluster} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                  <div className="flex items-center gap-2">
                    <Circle className="w-3 h-3" style={{ color: CLUSTER_COLORS[stat.cluster % CLUSTER_COLORS.length] }} fill="currentColor" />
                    <span className="text-sm">Cluster {stat.cluster}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-medium">{stat.points}</span>
                    <span className="text-xs text-muted-foreground ml-1">({stat.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 p-6 overflow-auto">
        {clusters.length > 0 ? (
          <div className="bg-card border rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">K-Means Clustering Results</h3>
            <ReactECharts option={chartOption} style={{ height: 500 }} opts={{ renderer: 'canvas' }} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <GitBranch className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg">Select columns and run clustering</p>
            <p className="text-sm mt-1">Uses K-Means algorithm with configurable clusters</p>
          </div>
        )}
      </div>
    </div>
  );
}
