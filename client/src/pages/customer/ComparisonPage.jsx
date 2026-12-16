import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, Filter, Loader2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, StatusBadge } from '../../components/common/UIPrimitives';
import { useCadWorkspaceStore } from '../../store/cadWorkspaceStore';
import { api } from '../../services/api';
import { formatInr, formatNumber } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function ComparisonPage() {
  const { savedCadModel, geometrySummary, fileMeta } = useCadWorkspaceStore();
  const [materials, setMaterials] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [selectedMats, setSelectedMats] = useState([]);
  const [selectedProcs, setSelectedProcs] = useState([]);
  const [qtyList, setQtyList] = useState([1, 10, 50]);
  const [comparisons, setComparisons] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/materials?available=true'), api.get('/processes')])
      .then(([mRes, pRes]) => {
        const mats = mRes.materials || [];
        const procs = pRes.processes || [];
        setMaterials(mats);
        setProcesses(procs);
        setSelectedMats(mats.slice(0, 4).map((m) => m._id));
        setSelectedProcs(procs.slice(0, 4).map((p) => p._id));
      })
      .catch((err) => toast.error('Load Error', err.message));
  }, []);

  const runComparison = async () => {
    if (!geometrySummary) return;
    setLoading(true);
    try {
      const res = await api.post('/pricing/compare', {
        ...(savedCadModel?._id ? { cadModelId: savedCadModel._id } : { geometry: geometrySummary }),
        materialIds: selectedMats,
        processIds: selectedProcs,
        quantities: qtyList,
      });
      setComparisons(res.comparisons || []);
    } catch (err) {
      toast.error('Comparison Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (geometrySummary && selectedMats.length > 0 && selectedProcs.length > 0) {
      runComparison();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometrySummary, selectedMats.length, selectedProcs.length]);

  const toggleItem = (arr, setArr, id) => {
    setArr(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  return (
    <AppShell
      title="Material & Process Comparison Matrix"
      subtitle="Compare manufacturing suitability, part weight, lead time, DFM score, and batch unit costs side-by-side."
      actions={
        <Link
          to="/app/new-quote"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
        >
          Back to Quote Builder
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      {!geometrySummary ? (
        <EmptyState
          icon={Box}
          title="No active CAD model loaded"
          description="Upload or select a sample CAD model in the Quote Workspace or CAD Viewer first to compare materials and processes."
          action={
            <Link
              to="/app/new-quote"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 text-white px-4 py-2 text-xs font-semibold"
            >
              Upload CAD Model
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Configuration Matrix Controls */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Comparing Part: <span className="font-tech text-blue-600">{fileMeta?.name}</span>
                </p>
                <p className="text-[11px] font-tech text-slate-500">
                  Volume: {formatNumber(geometrySummary.volumeCm3, 2)} cm³ · Bounds:{' '}
                  {formatNumber(geometrySummary.dimensionsMm?.x, 1)}×{formatNumber(geometrySummary.dimensionsMm?.y, 1)}×
                  {formatNumber(geometrySummary.dimensionsMm?.z, 1)} mm
                </p>
              </div>
              <button
                type="button"
                onClick={runComparison}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white px-4 py-2 text-xs font-semibold"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
                Recalculate Matrix
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Processes</p>
                <div className="flex flex-wrap gap-1.5">
                  {processes.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => toggleItem(selectedProcs, setSelectedProcs, p._id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                        selectedProcs.includes(p._id)
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Materials</p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {materials.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => toggleItem(selectedMats, setSelectedMats, m._id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                        selectedMats.includes(m._id)
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Quantity Tiers</p>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 5, 10, 25, 50, 100].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => toggleItem(qtyList, setQtyList, q)}
                      className={`px-2.5 py-1 rounded-md text-xs font-tech border ${
                        qtyList.includes(q)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {q} pcs
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Process</th>
                    <th className="px-4 py-3 font-medium">Material</th>
                    <th className="px-4 py-3 font-medium">Qty</th>
                    <th className="px-4 py-3 font-medium">Suitability</th>
                    <th className="px-4 py-3 font-medium">DFM Score</th>
                    <th className="px-4 py-3 font-medium">Part Weight</th>
                    <th className="px-4 py-3 font-medium">Lead Time</th>
                    <th className="px-4 py-3 font-medium">Unit Cost</th>
                    <th className="px-4 py-3 font-medium">Total Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {comparisons.map((row, idx) => (
                    <tr
                      key={`${row.processId}-${row.materialId}-${row.quantity}-${idx}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{row.processName}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{row.materialName}</td>
                      <td className="px-4 py-3 font-tech">{row.quantity}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.suitability} />
                      </td>
                      <td className="px-4 py-3 font-tech font-semibold">
                        {row.dfmScore}/100{' '}
                        <span className="text-[10px] text-slate-400">
                          ({row.warningsCount}W / {row.failuresCount}F)
                        </span>
                      </td>
                      <td className="px-4 py-3 font-tech">{formatNumber(row.partWeightKg * 1000, 1)} g</td>
                      <td className="px-4 py-3 font-tech">{row.leadTimeDays} days</td>
                      <td className="px-4 py-3 font-tech font-semibold text-blue-600 dark:text-blue-400">
                        {formatInr(row.unitCostInr)}
                      </td>
                      <td className="px-4 py-3 font-tech font-bold text-slate-900 dark:text-white">
                        {formatInr(row.totalCostInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

