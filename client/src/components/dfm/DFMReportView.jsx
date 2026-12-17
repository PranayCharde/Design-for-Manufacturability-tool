import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { StatusBadge } from '../common/UIPrimitives';
import { DfmScoreGauge } from '../common/EngineeringCharts';

export function DFMReportView({ analysis, onProcessSwitch, availableProcesses = [] }) {
  if (!analysis) return null;

  const score = analysis.score ?? 0;
  const scoreColor =
    score >= 80 ? 'text-emerald-600 dark:text-emerald-400' : score >= 55 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DfmScoreGauge score={score} />
            <div>
              <p className="text-xs uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400">
                Design for Manufacturability (DFM) Report
              </p>
              <div className="flex items-center gap-3 mt-1">
                <span className={`text-2xl font-bold font-tech ${scoreColor}`}>{score}/100</span>
                <StatusBadge status={analysis.overallStatus} />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Evaluated {analysis.evaluatedCheckCount ?? 0} of {analysis.totalCheckCount ?? analysis.checks?.length ?? 0} rule checks deterministically from extracted geometry.
              </p>
            </div>
          </div>

          {availableProcesses.length > 0 && onProcessSwitch && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Evaluate Rules For Process:
              </label>
              <select
                value={analysis.processCode || analysis.processId}
                onChange={(e) => onProcessSwitch(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
              >
                {availableProcesses.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {analysis.recommendations?.length > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Manufacturing Recommendations
            </p>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {analysis.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Individual Rule Checks */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Rule-by-Rule Engineering Checks</h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Unmeasured features are never marked Pass
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(analysis.checks || []).map((chk) => (
            <div key={chk.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{chk.name}</span>
                    <StatusBadge status={chk.status} />
                    {chk.isApproximate && (
                      <span className="text-[10px] font-tech uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        Mesh Heuristic
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{chk.explanation}</p>
                  {chk.suggestion && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      Suggestion: {chk.suggestion}
                    </p>
                  )}
                </div>

                <div className="text-right font-tech text-xs shrink-0 space-y-0.5">
                  <div className="text-slate-900 dark:text-slate-100 font-semibold">{chk.measuredValue || '—'}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Target: {chk.recommendedValue || '—'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          DFM checks compute raycast wall thickness, dihedral angles, overhang normals, and Z-axis occlusion from real CAD mesh vertices.
          {analysis.checks?.some((c) => c.status === 'Not supported' || c.status === 'Unknown')
            ? ' Checks marked "Not supported" or "Unknown" indicate missing B-Rep topology or unisolated features.'
            : ''}
        </span>
      </div>
    </div>
  );
}

