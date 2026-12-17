import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard, StatCard } from '../../components/common/UIPrimitives';
import { AnalyticsBarChart } from '../../components/common/EngineeringCharts';
import { api } from '../../services/api';
import { formatInr } from '../../utils/formatters';
import { BarChart3, IndianRupee } from 'lucide-react';
import { toast } from '../../store/toastStore';

export function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res))
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Platform Analytics" subtitle="Quotation conversion, manufacturing process mix, and CAD format distribution.">
      {loading || !data ? (
        <SkeletonCard lines={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <StatCard
              label="Total Quoted Volume"
              value={formatInr(data.revenueStats?.totalQuoteValueInr || 0)}
              icon={IndianRupee}
              accent="blue"
            />
            <StatCard
              label="Average Quotation Value"
              value={formatInr(data.revenueStats?.avgQuoteValueInr || 0)}
              icon={BarChart3}
              accent="emerald"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-semibold mb-4">Quotations by Status</h3>
              <AnalyticsBarChart
                items={(data.quotesByStatus || []).map((r) => ({
                  label: r._id,
                  value: r.count,
                  amount: r.valueInr,
                }))}
                valueFormatter={(v, item) => `${v} (${formatInr(item.amount)})`}
                barColor="#2563EB"
              />
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-semibold mb-4">Demand by Process</h3>
              <AnalyticsBarChart
                items={(data.quotesByProcess || []).map((r) => ({
                  label: r._id || 'Unassigned',
                  value: r.valueInr || 0,
                  count: r.count,
                }))}
                valueFormatter={(v, item) => `${item.count} · ${formatInr(v)}`}
                barColor="#10B981"
              />
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-semibold mb-4">Uploaded CAD Formats</h3>
              <AnalyticsBarChart
                items={(data.formatBreakdown || []).map((r) => ({
                  label: String(r._id || '').toUpperCase(),
                  value: r.count,
                }))}
                valueFormatter={(v) => `${v} models`}
                barColor="#F59E0B"
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
