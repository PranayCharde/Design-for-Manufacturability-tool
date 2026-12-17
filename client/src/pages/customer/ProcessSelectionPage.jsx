import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard } from '../../components/common/UIPrimitives';
import {
  AdditivePrintIcon,
  CncMillingIcon,
  CncTurningIcon,
  SheetMetalIcon,
} from '../../components/common/EngineeringIcons';
import { api } from '../../services/api';
import { useCadWorkspaceStore } from '../../store/cadWorkspaceStore';
import { toast } from '../../store/toastStore';

const ICON_MAP = {
  cnc_milling: CncMillingIcon,
  cnc_turning: CncTurningIcon,
  sheet_metal: SheetMetalIcon,
  fdm_3dp: AdditivePrintIcon,
  sla_3dp: AdditivePrintIcon,
  sls_3dp: AdditivePrintIcon,
};

export function ProcessSelectionPage() {
  const [processes, setProcesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const { selectedProcessCode, setWorkspaceData } = useCadWorkspaceStore();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/processes')
      .then((res) => setProcesses(res.processes || []))
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (proc) => {
    setWorkspaceData({ selectedProcessCode: proc.code, finishingCode: '' });
    toast.success('Process Selected', `${proc.name} set for your quotation.`);
    navigate('/app/new-quote');
  };

  return (
    <AppShell
      title="Manufacturing Processes & Capabilities"
      subtitle="Review tolerances, work envelopes, hourly machine rates, and surface finishing options."
    >
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {processes.map((p) => {
            const Icon = ICON_MAP[p.code] || CncMillingIcon;
            const isSelected = selectedProcessCode === p.code;
            return (
              <div
                key={p._id}
                className={`rounded-xl border bg-white dark:bg-slate-900 p-5 flex flex-col justify-between ${
                  isSelected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-900 text-blue-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-tech text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {p.constraints?.toleranceMm || '±0.05 mm'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-3">{p.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{p.description}</p>

                  <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <dt className="text-slate-400">Machine Rate</dt>
                      <dd className="font-tech font-semibold">₹{p.machineHourlyRateInr}/hr</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Setup Cost</dt>
                      <dd className="font-tech font-semibold">₹{p.setupCostInr}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Max Envelope</dt>
                      <dd className="font-tech font-semibold">{(p.constraints?.maxEnvelopeMm || []).join('×')} mm</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Est. Lead Time</dt>
                      <dd className="font-tech font-semibold">{p.estimatedLeadTimeDays} days</dd>
                    </div>
                  </dl>

                  {p.finishingOptions?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {p.finishingOptions.map((f) => (
                        <span
                          key={f.code}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          {f.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSelect(p)}
                  className={`mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  {isSelected ? 'Selected Process' : 'Select Process'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

