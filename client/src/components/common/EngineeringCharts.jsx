import React from 'react';
import { formatInr } from '../../utils/formatters';

export function DfmScoreGauge({ score = 0, size = 76 }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const color = clamped >= 80 ? '#10B981' : clamped >= 55 ? '#F59E0B' : '#EF4444';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-sm font-bold font-tech text-slate-900 dark:text-white">{clamped}</span>
    </div>
  );
}

export function CostStackedBar({ breakdown = {} }) {
  const groups = [
    {
      label: 'Material & Wastage',
      value: (breakdown.rawMaterialCost || 0) + (breakdown.materialWastageCost || 0),
      color: '#2563EB',
    },
    {
      label: 'Machining / Print',
      value: breakdown.machiningCost || 0,
      color: '#0EA5E9',
    },
    {
      label: 'Setup, Tooling & Labour',
      value: (breakdown.setupCost || 0) + (breakdown.toolingCost || 0) + (breakdown.labourCost || 0),
      color: '#10B981',
    },
    {
      label: 'Finishing, QC & Pack',
      value: (breakdown.finishingCost || 0) + (breakdown.inspectionCost || 0) + (breakdown.packagingCost || 0),
      color: '#F59E0B',
    },
    {
      label: 'Overhead & Margin',
      value: (breakdown.overheadCost || 0) + (breakdown.profitMarginCost || 0),
      color: '#64748B',
    },
  ];

  const total = Math.max(
    1,
    groups.reduce((sum, g) => sum + g.value, 0)
  );

  return (
    <div className="space-y-2.5">
      <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
        {groups.map((g) => {
          const pct = (g.value / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={g.label}
              style={{ width: `${pct}%`, backgroundColor: g.color }}
              title={`${g.label}: ${formatInr(g.value)} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
        {groups.map((g) => (
          <div key={g.label} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: g.color }} />
            <span>{g.label}:</span>
            <span className="font-tech font-semibold text-slate-900 dark:text-white">
              {((g.value / total) * 100).toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsBarChart({ items = [], valueFormatter = (v) => v, barColor = '#2563EB' }) {
  const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));

  if (items.length === 0) {
    return <p className="text-xs text-slate-400">No data recorded yet.</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.max(4, Math.round(((Number(item.value) || 0) / maxVal) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate pr-2">{item.label}</span>
              <span className="font-tech font-semibold text-slate-900 dark:text-white shrink-0">
                {valueFormatter(item.value, item)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

