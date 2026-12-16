import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard, StatCard } from '../../components/common/UIPrimitives';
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
              <div className="space-y-2.5 text-xs">
                {(data.quotesByStatus || []).map((row) => (
                  <div key={row._id} className="flex items-center justify-between">
                    <span>{row._id}</span>
                    <span className="font-tech font-semibold">
                      {row.count} ({formatInr(row.valueInr)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-semibold mb-4">Demand by Process</h3>
              <div className="space-y-2.5 text-xs">
                {(data.quotesByProcess || []).map((row) => (
                  <div key={row._id || 'unknown'} className="flex items-center justify-between">
                    <span>{row._id || 'Unassigned'}</span>
                    <span className="font-tech font-semibold">
                      {row.count} ({formatInr(row.valueInr)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="text-sm font-semibold mb-4">Uploaded CAD Formats</h3>
              <div className="space-y-2.5 text-xs">
                {(data.formatBreakdown || []).map((row) => (
                  <div key={row._id} className="flex items-center justify-between">
                    <span className="uppercase font-tech">{row._id}</span>
                    <span className="font-tech font-semibold">{row.count} models</span>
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

