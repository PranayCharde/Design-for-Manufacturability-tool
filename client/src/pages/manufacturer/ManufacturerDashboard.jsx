import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Clock, FileCheck2, IndianRupee, Wrench } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { api } from '../../services/api';
import { formatDate, formatInr } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function ManufacturerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/manufacturer/dashboard')
      .then((res) => setData(res))
      .catch((err) => toast.error('Dashboard Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Manufacturer Operations Dashboard"
      subtitle="Review customer RFQs, inspect CAD DFM diagnostics, and manage shop floor rates."
      actions={
        <Link
          to="/manufacturer/requests"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
        >
          Review Requests
        </Link>
      }
    >
      {loading || !data ? (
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
              label="Incoming RFQs"
              value={data.stats.totalRequests}
              sublabel={`${data.stats.pendingReview} pending review`}
              icon={FileCheck2}
              accent="blue"
            />
            <StatCard
              label="Quoted / Active"
              value={data.stats.quotedCount + data.stats.acceptedCount}
              sublabel={`${data.stats.acceptedCount} accepted orders`}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Active Machines"
              value={data.stats.machinesCount}
              sublabel={`${data.stats.materialsCount} materials stocked`}
              icon={Wrench}
              accent="slate"
            />
            <StatCard
              label="Quote Pipeline"
              value={formatInr(data.stats.pipelineValueInr)}
              sublabel="Total quoted INR"
              icon={IndianRupee}
              accent="amber"
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent Customer Quotation Requests</h2>
                <Link to="/manufacturer/requests" className="text-xs font-semibold text-blue-600 hover:underline">
                  Manage all
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Quote #</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Part / Process</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Est. Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(data.recentRequests || []).map((req) => (
                      <tr key={req._id}>
                        <td className="px-4 py-3 font-tech font-semibold text-blue-600">{req.quoteNumber}</td>
                        <td className="px-4 py-3">{req.customerId?.name}</td>
                        <td className="px-4 py-3">
                          {req.cadModelId?.originalFilename} · {req.processId?.name}
                        </td>
                        <td className="px-4 py-3 font-tech">{req.quantity}</td>
                        <td className="px-4 py-3 font-tech font-semibold">{formatInr(req.totalPriceInr)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={req.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold">Shop Activity History</h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
                {(data.recentLogs || []).map((log) => (
                  <div key={log._id} className="p-3.5 text-xs">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span className="font-tech text-blue-500">{log.action}</span>
                      <span>{formatDate(log.createdAt)}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 mt-1">
                      {log.actorId?.name || 'System'} ({log.actorRole}) updated {log.resourceType}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

