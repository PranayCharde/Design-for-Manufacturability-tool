import React, { useEffect, useState } from 'react';
import { Activity, Box, FileCheck2, Layers, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard, StatCard } from '../../components/common/UIPrimitives';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res))
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Platform Administration" subtitle="System-wide telemetry, user governance, DFM thresholds, and catalog controls.">
      {loading || !data ? (
        <SkeletonCard lines={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Users"
              value={data.stats.usersTotal}
              sublabel={`${data.stats.customersCount} customers · ${data.stats.manufacturersCount} manufacturers`}
              icon={Users}
              accent="blue"
            />
            <StatCard
              label="CAD Models Analyzed"
              value={data.stats.cadModelsCount}
              sublabel="Across all formats"
              icon={Box}
              accent="slate"
            />
            <StatCard
              label="Total Quotations"
              value={data.stats.quotationsCount}
              sublabel="Locked pricing snapshots"
              icon={FileCheck2}
              accent="emerald"
            />
            <StatCard
              label="Materials / Processes"
              value={`${data.stats.materialsCount} / ${data.stats.processesCount}`}
              sublabel="Active catalog entries"
              icon={Layers}
              accent="amber"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold">Recent Security & Audit Logs</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(data.recentLogs || []).map((log) => (
                    <tr key={log._id}>
                      <td className="px-4 py-2.5 font-tech text-blue-600">{log.action}</td>
                      <td className="px-4 py-2.5">{log.actorId?.email || 'System'}</td>
                      <td className="px-4 py-2.5 uppercase font-tech text-[11px]">{log.actorRole}</td>
                      <td className="px-4 py-2.5">{log.resourceType}</td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(log.createdAt)}</td>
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

