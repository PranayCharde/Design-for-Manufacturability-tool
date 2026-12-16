import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, CheckCircle2, Clock, FileCheck2, PlusCircle, TrendingUp } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, SkeletonCard, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { api } from '../../services/api';
import { formatDate, formatInr } from '../../utils/formatters';

export function CustomerDashboard() {
  const [loading, setLoading] = useState(true);
  const [quotes, setQuotes] = useState([]);
  const [cadModels, setCadModels] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/quotes'), api.get('/cad')])
      .then(([qRes, cRes]) => {
        setQuotes(qRes.quotations || []);
        setCadModels(cRes.models || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalSpend = quotes
    .filter((q) => ['Quoted', 'Accepted', 'Completed'].includes(q.status))
    .reduce((acc, q) => acc + (q.totalPriceInr || 0), 0);

  return (
    <AppShell
      title="Engineering & Procurement Dashboard"
      subtitle="Upload CAD models, inspect DFM manufacturability, and track manufacturing quotations."
      actions={
        <Link
          to="/app/new-quote"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          New Quotation
        </Link>
      }
    >
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Analyzed CAD Models"
              value={cadModels.length}
              sublabel="Stored geometry snapshots"
              icon={Box}
              accent="blue"
            />
            <StatCard
              label="Total Quotations"
              value={quotes.length}
              sublabel={`${quotes.filter((q) => q.status === 'Submitted' || q.status === 'Under review').length} awaiting review`}
              icon={FileCheck2}
              accent="amber"
            />
            <StatCard
              label="Accepted / Completed"
              value={quotes.filter((q) => q.status === 'Accepted' || q.status === 'Completed').length}
              sublabel="Production orders"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Quoted Pipeline Value"
              value={formatInr(totalSpend)}
              sublabel="Estimated INR value"
              icon={TrendingUp}
              accent="slate"
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Recent Quotations */}
            <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Quotations</h2>
                <Link to="/app/quotes" className="text-xs font-semibold text-blue-600 hover:underline">
                  View all
                </Link>
              </div>
              {quotes.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileCheck2}
                    title="No quotations generated yet"
                    description="Upload a 3D CAD file, run DFM checks, and generate your first manufacturing quotation."
                    action={
                      <Link
                        to="/app/new-quote"
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 text-white px-4 py-2 text-xs font-semibold"
                      >
                        <PlusCircle className="w-4 h-4" />
                        Create First Quote
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">Quote #</th>
                        <th className="px-4 py-3 font-medium">CAD Part</th>
                        <th className="px-4 py-3 font-medium">Process / Material</th>
                        <th className="px-4 py-3 font-medium">Qty</th>
                        <th className="px-4 py-3 font-medium">Total</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {quotes.slice(0, 6).map((q) => (
                        <tr key={q._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-3 font-tech font-semibold">
                            <Link to={`/app/quotes/${q._id}`} className="text-blue-600 hover:underline">
                              {q.quoteNumber}
                            </Link>
                          </td>
                          <td className="px-4 py-3 truncate max-w-[160px] text-slate-800 dark:text-slate-200">
                            {q.cadModelId?.originalFilename || 'Part'}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {q.processId?.name} · {q.materialId?.name}
                          </td>
                          <td className="px-4 py-3 font-tech">{q.quantity}</td>
                          <td className="px-4 py-3 font-tech font-semibold">{formatInr(q.totalPriceInr)}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={q.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent CAD Models */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent CAD Uploads</h2>
                <Link to="/app/viewer" className="text-xs font-semibold text-blue-600 hover:underline">
                  CAD Viewer
                </Link>
              </div>
              {cadModels.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No CAD models analyzed yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cadModels.slice(0, 5).map((m) => (
                    <div key={m._id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {m.originalFilename}
                        </p>
                        <p className="text-[11px] font-tech text-slate-500 mt-0.5">
                          {(m.format || '').toUpperCase()} · {m.geometrySummary?.dimensionsMm?.x?.toFixed(0)}×
                          {m.geometrySummary?.dimensionsMm?.y?.toFixed(0)}×
                          {m.geometrySummary?.dimensionsMm?.z?.toFixed(0)} mm
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{formatDate(m.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

