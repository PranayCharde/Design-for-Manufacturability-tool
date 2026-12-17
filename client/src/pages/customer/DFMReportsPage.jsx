import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Download, FileCheck2, ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, SkeletonCard } from '../../components/common/UIPrimitives';
import { DFMReportView } from '../../components/dfm/DFMReportView';
import { api } from '../../services/api';
import { formatDate, formatNumber } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function DFMReportsPage() {
  const [models, setModels] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/cad'), api.get('/processes')])
      .then(([cRes, pRes]) => {
        const list = cRes.models || [];
        setModels(list);
        setProcesses(pRes.processes || []);
        if (list.length > 0) {
          loadModelDetails(list[0]._id);
        }
      })
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadModelDetails = async (id) => {
    try {
      const res = await api.get(`/cad/${id}`);
      setSelectedModel(res.cadModel);
      setAnalyses(res.analyses || []);
    } catch (err) {
      toast.error('CAD Load Failed', err.message);
    }
  };

  const handleProcessSwitch = async (processCode) => {
    if (!selectedModel?._id) return;
    try {
      const res = await api.post(`/cad/${selectedModel._id}/reanalyze`, { processCode });
      setAnalyses((prev) => [res.analysis, ...prev]);
      toast.success('DFM Evaluated', `Analyzed for ${processCode}.`);
    } catch (err) {
      toast.error('Evaluation Failed', err.message);
    }
  };

  const handleDownloadSource = async () => {
    if (!selectedModel?._id) return;
    try {
      const blob = await api.downloadBlob(`/cad/${selectedModel._id}/file`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = selectedModel.originalFilename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Download Unavailable', err.message);
    }
  };

  return (
    <AppShell
      title="DFM Analysis Reports"
      subtitle="Browse saved CAD geometry records and inspect rule-based manufacturability evaluations."
      actions={
        <Link
          to="/app/viewer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
        >
          <Box className="w-4 h-4" />
          Analyze New CAD
        </Link>
      }
    >
      {loading ? (
        <SkeletonCard lines={5} />
      ) : models.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No DFM analyses saved yet"
          description="Upload a CAD file in the CAD Viewer or New Quotation workspace to generate a manufacturability report."
          action={
            <Link to="/app/viewer" className="rounded-lg bg-blue-600 text-white px-4 py-2 text-xs font-semibold">
              Open CAD Viewer
            </Link>
          }
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden h-fit">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Analyzed CAD Parts ({models.length})
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {models.map((m) => (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => loadModelDetails(m._id)}
                  className={`w-full text-left p-3.5 transition-colors ${
                    selectedModel?._id === m._id
                      ? 'bg-blue-50 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {m.originalFilename}
                  </div>
                  <div className="text-[11px] font-tech text-slate-500 mt-0.5">
                    {(m.format || '').toUpperCase()} · {formatNumber(m.geometrySummary?.volumeCm3, 1)} cm³ ·{' '}
                    {formatDate(m.createdAt)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {selectedModel && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{selectedModel.originalFilename}</h2>
                  <p className="text-xs font-tech text-slate-500">
                    {formatNumber(selectedModel.geometrySummary?.dimensionsMm?.x, 1)} ×{' '}
                    {formatNumber(selectedModel.geometrySummary?.dimensionsMm?.y, 1)} ×{' '}
                    {formatNumber(selectedModel.geometrySummary?.dimensionsMm?.z, 1)} mm ·{' '}
                    {selectedModel.hasBrep ? 'B-Rep' : 'Mesh'}
                  </p>
                </div>
                {selectedModel.storageKey && (
                  <button
                    type="button"
                    onClick={handleDownloadSource}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-blue-500"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download CAD File
                  </button>
                )}
              </div>
            )}

            {analyses[0] ? (
              <DFMReportView
                analysis={analyses[0]}
                availableProcesses={processes}
                onProcessSwitch={handleProcessSwitch}
              />
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-xs text-slate-500">
                Select a process to run DFM evaluation for this part.
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

