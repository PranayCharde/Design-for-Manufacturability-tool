import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Box, Check, Download, Eye, FileText, Loader2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, SkeletonCard, StatusBadge } from '../../components/common/UIPrimitives';
import { useCadProcessor } from '../../hooks/useCadProcessor';
import { api } from '../../services/api';
import { formatDate, formatInr, formatNumber } from '../../utils/formatters';
import { QUOTATION_STATUSES } from '@shared/constants/dfmRules.js';
import { toast } from '../../store/toastStore';

export function ManufacturerRequestsPage() {
  const navigate = useNavigate();
  const { processFile, processing: openingViewer } = useCadProcessor();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [statusVal, setStatusVal] = useState('Quoted');
  const [notesVal, setNotesVal] = useState('');
  const [priceOverride, setPriceOverride] = useState('');
  const [leadDays, setLeadDays] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRequests = () => {
    setLoading(true);
    api
      .get('/manufacturer/requests')
      .then((res) => setRequests(res.requests || []))
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openInspector = (req) => {
    setSelected(req);
    setStatusVal(req.status);
    setNotesVal(req.manufacturerNotes || '');
    setPriceOverride(String(req.totalPriceInr || ''));
    setLeadDays(String(req.estimatedLeadTimeDays || ''));
  };

  const handleUpdateQuote = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/quotes/${selected._id}/status`, {
        status: statusVal,
        manufacturerNotes: notesVal,
        ...(priceOverride ? { overrideTotalPriceInr: Number(priceOverride) } : {}),
        ...(leadDays ? { estimatedLeadTimeDays: Number(leadDays) } : {}),
      });
      toast.success('Quotation Updated', `${selected.quoteNumber} updated to ${statusVal}.`);
      setSelected(null);
      loadRequests();
    } catch (err) {
      toast.error('Update Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Incoming Customer Quotation Requests"
      subtitle="Inspect CAD geometry, DFM check results, adjust pricing/lead times, and issue final quotes."
    >
      {loading ? (
        <SkeletonCard lines={5} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No quotation requests yet"
          description="Submitted customer RFQs will appear here for engineering review."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className={`${selected ? 'lg:col-span-7' : 'lg:col-span-12'} rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Quote #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Part</th>
                    <th className="px-4 py-3">Process / Material</th>
                    <th className="px-4 py-3">DFM</th>
                    <th className="px-4 py-3">Total (INR)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-tech font-semibold text-blue-600">{r.quoteNumber}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{r.customerId?.name}</div>
                        <div className="text-[11px] text-slate-400">{r.customerId?.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="truncate max-w-[140px]">{r.cadModelId?.originalFilename}</div>
                        <div className="text-[11px] font-tech text-slate-400">Qty: {r.quantity}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{r.processId?.name}</div>
                        <div className="text-[11px] text-slate-400">{r.materialId?.name}</div>
                      </td>
                      <td className="px-4 py-3 font-tech">{r.dfmSummary?.score ?? 0}/100</td>
                      <td className="px-4 py-3 font-tech font-semibold">{formatInr(r.totalPriceInr)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openInspector(r)}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-blue-600 text-white px-2.5 py-1.5 text-xs font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold font-tech">{selected.quoteNumber}</h3>
                <Link to={`/app/quotes/${selected._id}`} className="text-xs text-blue-600 hover:underline">
                  Full Quote & Enquiries
                </Link>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">CAD Geometry Summary</div>
                  {selected.cadModelId?.storageKey && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={openingViewer}
                        onClick={async () => {
                          try {
                            const blob = await api.downloadBlob(`/cad/${selected.cadModelId._id}/file`);
                            const file = new File([blob], selected.cadModelId.originalFilename);
                            await processFile(file, {
                              units: selected.cadModelId.units || 'mm',
                              processCode: selected.processId?.code || 'cnc_milling',
                              persistToServer: false,
                            });
                            navigate('/app/viewer');
                          } catch (err) {
                            toast.error('3D Inspection Failed', err.message);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded bg-blue-600 text-white px-2 py-1 text-[11px] font-medium"
                      >
                        <Box className="w-3 h-3" />
                        {openingViewer ? 'Loading...' : '3D View'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const blob = await api.downloadBlob(`/cad/${selected.cadModelId._id}/file`);
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = selected.cadModelId.originalFilename;
                            a.click();
                            URL.revokeObjectURL(url);
                          } catch (err) {
                            toast.error('Download Failed', err.message);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-600 px-2 py-1 text-[11px] font-medium"
                      >
                        <Download className="w-3 h-3" />
                        CAD
                      </button>
                    </div>
                  )}
                </div>
                <div className="font-tech text-slate-600 dark:text-slate-300">
                  Dims: {formatNumber(selected.cadModelId?.geometrySummary?.dimensionsMm?.x, 1)} ×{' '}
                  {formatNumber(selected.cadModelId?.geometrySummary?.dimensionsMm?.y, 1)} ×{' '}
                  {formatNumber(selected.cadModelId?.geometrySummary?.dimensionsMm?.z, 1)} mm
                </div>
                <div className="font-tech text-slate-600 dark:text-slate-300">
                  Vol: {formatNumber(selected.cadModelId?.geometrySummary?.volumeCm3, 2)} cm³ | Area:{' '}
                  {formatNumber(selected.cadModelId?.geometrySummary?.surfaceAreaCm2, 1)} cm²
                </div>
                <div>
                  DFM Score: <span className="font-tech font-bold">{selected.dfmSummary?.score}/100</span> (
                  {selected.dfmSummary?.overallStatus})
                </div>
              </div>

              <form onSubmit={handleUpdateQuote} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Quotation Status</label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                  >
                    {QUOTATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Final Total (INR)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={priceOverride}
                      onChange={(e) => setPriceOverride(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-tech"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Lead Time (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={leadDays}
                      onChange={(e) => setLeadDays(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-tech"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Manufacturer Engineering Notes</label>
                  <textarea
                    rows={3}
                    value={notesVal}
                    onChange={(e) => setNotesVal(e.target.value)}
                    placeholder="Confirm fixture assumptions, tolerance callouts, or DFM feedback..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white py-2 text-xs font-semibold"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Save Quote Response
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                  >
                    Close
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

