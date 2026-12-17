import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Download, FileBox, MessageSquare, Send, XCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard, StatusBadge } from '../../components/common/UIPrimitives';
import { CostStackedBar } from '../../components/common/EngineeringCharts';
import { DFMReportView } from '../../components/dfm/DFMReportView';
import { api } from '../../services/api';
import { formatDate, formatInr, formatNumber } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';

export function QuotationDetailsPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const [quote, setQuote] = useState(null);
  const [enquiry, setEnquiry] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qRes, eRes] = await Promise.all([
        api.get(`/quotes/${id}`),
        api.get(`/quotes/${id}/enquiries`),
      ]);
      setQuote(qRes.quotation);
      setEnquiry(eRes.enquiry);
    } catch (err) {
      toast.error('Failed to load quotation', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleDownloadPdf = async () => {
    try {
      const blob = await api.downloadBlob(`/quotes/${id}/pdf`);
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

  const handleDownloadCad = async () => {
    try {
      const blob = await api.downloadBlob(`/cad/${quote.cadModelId._id}/file`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = quote.cadModelId.originalFilename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('CAD Download Unavailable', err.message);
    }
  };

  const handleStatusChange = async (status) => {
    try {
      const res = await api.patch(`/quotes/${id}/status`, { status });
      setQuote((prev) => ({ ...prev, status: res.quotation.status }));
      toast.success('Status Updated', `Quotation marked as ${status}.`);
    } catch (err) {
      toast.error('Update Failed', err.message);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    try {
      const res = await api.post(`/quotes/${id}/enquiries`, { message: messageText.trim() });
      setEnquiry(res.enquiry);
      setMessageText('');
    } catch (err) {
      toast.error('Message Error', err.message);
    }
  };

  return (
    <AppShell
      title={quote ? `Quotation ${quote.quoteNumber}` : 'Quotation Details'}
      subtitle={quote ? `Immutable cost snapshot & DFM report for ${quote.cadModelId?.originalFilename}` : ''}
      actions={
        quote && (
          <div className="flex items-center gap-2">
            {quote.cadModelId?.storageKey && (
              <button
                type="button"
                onClick={handleDownloadCad}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:border-blue-500"
              >
                <FileBox className="w-4 h-4" />
                Download CAD
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Download PDF Quote
            </button>
          </div>
        )
      }
    >
      {loading || !quote ? (
        <SkeletonCard lines={6} />
      ) : (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold font-tech text-slate-900 dark:text-white">
                  {quote.quoteNumber}
                </span>
                <StatusBadge status={quote.status} />
              </div>
              <p className="text-xs text-slate-500">
                Created {formatDate(quote.createdAt)} · Valid until {formatDate(quote.validUntil)} · Lead time:{' '}
                <span className="font-tech font-semibold text-slate-800 dark:text-slate-200">
                  {quote.estimatedLeadTimeDays} business days
                </span>
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-2xl font-bold font-tech text-slate-900 dark:text-white">
                  {formatInr(quote.totalPriceInr)}
                </div>
                <div className="text-xs font-tech text-slate-500">
                  {formatInr(quote.unitPriceInr)} / pc × {quote.quantity} pcs (excl. 18% GST)
                </div>
                <div className="text-[11px] font-tech text-slate-400">
                  Incl. 18% GST: {formatInr((quote.totalPriceInr || 0) * 1.18)}
                </div>
              </div>

              {user?.role === 'customer' && ['Quoted', 'Submitted'].includes(quote.status) && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange('Accepted')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('Rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 text-rose-600 hover:bg-rose-50 px-3 py-2 text-xs font-semibold"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Snapshot Cost Breakdown */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Locked Cost Breakdown Snapshot
              </h2>
              <CostStackedBar breakdown={quote.pricingSnapshot?.breakdown || {}} />
              <dl className="space-y-2 text-xs">
                {Object.entries(quote.pricingSnapshot?.breakdown || {}).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-600 dark:text-slate-300 capitalize">
                      {k.replace(/([A-Z])/g, ' $1').trim()}
                    </dt>
                    <dd className="font-tech font-medium text-slate-900 dark:text-white">{formatInr(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Part & Manufacturing Spec */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Part & Specification</h2>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">CAD File</dt>
                  <dd className="font-tech font-medium">{quote.cadModelId?.originalFilename}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Dimensions</dt>
                  <dd className="font-tech">
                    {formatNumber(quote.cadModelId?.geometrySummary?.dimensionsMm?.x, 1)} ×{' '}
                    {formatNumber(quote.cadModelId?.geometrySummary?.dimensionsMm?.y, 1)} ×{' '}
                    {formatNumber(quote.cadModelId?.geometrySummary?.dimensionsMm?.z, 1)} mm
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Material</dt>
                  <dd className="font-medium">{quote.materialId?.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Process</dt>
                  <dd className="font-medium">{quote.processId?.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Finish</dt>
                  <dd className="font-medium">{quote.finishingName}</dd>
                </div>
              </dl>

              {(quote.customerNotes || quote.manufacturerNotes) && (
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1">
                  {quote.customerNotes && (
                    <p><span className="font-semibold">Customer Notes:</span> {quote.customerNotes}</p>
                  )}
                  {quote.manufacturerNotes && (
                    <p><span className="font-semibold text-blue-600">Manufacturer Notes:</span> {quote.manufacturerNotes}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* DFM Snapshot */}
          {quote.analysisId && <DFMReportView analysis={quote.analysisId} />}

          {/* Enquiry / Engineering Clarification Thread */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              Engineering Enquiry & Revision Thread
            </h3>

            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {!enquiry?.messages?.length ? (
                <p className="text-xs text-slate-500">No messages yet. Ask about tolerances, lead times, or DFM changes.</p>
              ) : (
                enquiry.messages.map((m, i) => (
                  <div key={i} className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-semibold uppercase text-blue-600">{m.senderRole}</span>
                      <span>{formatDate(m.createdAt)}</span>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200">{m.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write a technical message regarding this quotation..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white px-4 py-2 text-xs font-semibold"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

