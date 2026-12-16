import React from 'react';
import { CheckCircle2, Info, Layers } from 'lucide-react';
import { formatBytes, formatNumber } from '../../utils/formatters';

export function ModelInfoPanel({ fileMeta, geometrySummary }) {
  if (!geometrySummary) return null;
  const dims = geometrySummary.dimensionsMm || { x: 0, y: 0, z: 0 };

  const rows = [
    { label: 'Format / Type', value: `${(fileMeta?.format || '').toUpperCase()} (${fileMeta?.hasBrep ? 'B-Rep Solid/Surface' : fileMeta?.formatCategory === 'drawing_2d' ? '2D Vector Profile' : 'Triangulated Mesh'})` },
    { label: 'Length (X)', value: `${formatNumber(dims.x, 2)} mm` },
    { label: 'Width (Y)', value: `${formatNumber(dims.y, 2)} mm` },
    { label: 'Height (Z)', value: `${formatNumber(dims.z, 2)} mm` },
    { label: 'Volume', value: `${formatNumber(geometrySummary.volumeCm3, 3)} cm³` },
    { label: 'Surface Area', value: `${formatNumber(geometrySummary.surfaceAreaCm2, 2)} cm²` },
    { label: 'Triangle Count', value: (geometrySummary.triangleCount || 0).toLocaleString() },
    { label: 'Solids (B-Rep)', value: geometrySummary.solidCount !== null && geometrySummary.solidCount !== undefined ? geometrySummary.solidCount : 'N/A (Mesh)' },
    { label: 'Faces (B-Rep)', value: geometrySummary.faceCount !== null && geometrySummary.faceCount !== undefined ? geometrySummary.faceCount : 'N/A (Mesh)' },
    { label: 'Edges', value: geometrySummary.edgeCount !== null && geometrySummary.edgeCount !== undefined ? geometrySummary.edgeCount.toLocaleString() : 'N/A' },
    { label: 'Watertight Manifold', value: geometrySummary.isClosedWatertight === true ? 'Closed Solid' : geometrySummary.isClosedWatertight === false ? 'Open Edges Detected' : 'Unchecked' },
    { label: 'Normalized Units', value: `${fileMeta?.units || 'mm'} → mm` },
    { label: 'File Size', value: formatBytes(fileMeta?.size) },
  ];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Extracted Geometry Metadata</h3>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {geometrySummary.isValidGeometry ? 'Valid Geometry' : 'Check Warnings'}
        </span>
      </div>

      <dl className="divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((r) => (
          <div key={r.label} className="py-2 flex items-center justify-between gap-4 text-xs">
            <dt className="text-slate-500 dark:text-slate-400">{r.label}</dt>
            <dd className="font-tech font-medium text-slate-900 dark:text-slate-100 text-right">{r.value}</dd>
          </div>
        ))}
      </dl>

      {!fileMeta?.hasBrep && (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <span>
            Triangulated mesh / 2D format loaded. Native B-Rep solid/face analytics require STEP or IGES files; unmeasurable B-Rep features are marked honestly in DFM.
          </span>
        </div>
      )}
    </div>
  );
}

