import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileCheck2, PlusCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, SkeletonCard, StatusBadge } from '../../components/common/UIPrimitives';
import { api } from '../../services/api';
import { formatDate, formatInr } from '../../utils/formatters';
import { QUOTATION_STATUSES } from '@shared/constants/dfmRules.js';
import { toast } from '../../store/toastStore';

export function QuotationHistoryPage() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    setLoading(true);
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    api
      .get(`/quotes${qs}`)
      .then((res) => setQuotes(res.quotations || []))
      .catch((err) => toast.error('Load Error', err.message))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const handleDownloadPdf = async (quote) => {
    try {
      const blob = await api.downloadBlob(`/quotes/${quote._id}/pdf`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${quote.quoteNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('PDF Download Failed', err.message);
    }
  };

  return (
    <AppShell
      title="Quotation History"
      subtitle="Track submitted RFQs, draft estimates, manufacturer responses, and download PDF quotations."
      actions={
        <Link
          to="/app/new-quote"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
        >
          <PlusCircle className="w-4 h-4" />
          New Quotation
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              statusFilter === ''
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            All
          </button>
          {QUOTATION_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonCard lines={5} />
        ) : quotes.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No quotations found"
            description="No quotations match the selected filter. Create a new CAD quotation to get started."
          />
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Quote #</th>
                    <th className="px-4 py-3 font-medium">Part File</th>
                    <th className="px-4 py-3 font-medium">Process</th>
                    <th className="px-4 py-3 font-medium">Material</th>
                    <th className="px-4 py-3 font-medium">Qty</th>
                    <th className="px-4 py-3 font-medium">DFM</th>
                    <th className="px-4 py-3 font-medium">Total (INR)</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {quotes.map((q) => (
                    <tr key={q._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-tech font-semibold">
                        <Link to={`/app/quotes/${q._id}`} className="text-blue-600 hover:underline">
                          {q.quoteNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 truncate max-w-[160px] text-slate-900 dark:text-white">
                        {q.cadModelId?.originalFilename}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{q.processId?.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{q.materialId?.name}</td>
                      <td className="px-4 py-3 font-tech">{q.quantity}</td>
                      <td className="px-4 py-3 font-tech">{q.dfmSummary?.score ?? 0}/100</td>
                      <td className="px-4 py-3 font-tech font-semibold text-slate-900 dark:text-white">
                        {formatInr(q.totalPriceInr)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(q.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(q)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:border-blue-500 hover:text-blue-600"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

