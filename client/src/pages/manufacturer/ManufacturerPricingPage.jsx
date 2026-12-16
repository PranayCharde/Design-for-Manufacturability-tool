import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';

export function ManufacturerPricingPage() {
  const [processes, setProcesses] = useState([]);
  const [config, setConfig] = useState(null);

  const loadAll = () => {
    Promise.all([api.get('/processes?all=true'), api.get('/pricing/config')])
      .then(([pRes, cRes]) => {
        setProcesses(pRes.processes || []);
        setConfig(cRes.config);
      })
      .catch((err) => toast.error('Load Failed', err.message));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveProcess = async (proc, patch) => {
    try {
      await api.patch(`/processes/${proc._id}`, patch);
      toast.success('Process Rates Saved', proc.name);
      loadAll();
    } catch (err) {
      toast.error('Save Failed', err.message);
    }
  };

  const handleSaveGlobalConfig = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/pricing/config', {
        stockAllowancePerSideMm: Number(config.stockAllowancePerSideMm),
        inspectionRatePercent: Number(config.inspectionRatePercent),
        packagingBaseInr: Number(config.packagingBaseInr),
        packagingPerPartInr: Number(config.packagingPerPartInr),
        overheadPercent: Number(config.overheadPercent),
        profitMarginPercent: Number(config.profitMarginPercent),
      });
      toast.success('Pricing Configuration Saved', 'Global overhead & wastage factors updated.');
    } catch (err) {
      toast.error('Save Failed', err.message);
    }
  };

  return (
    <AppShell
      title="Manufacturing Process & Cost Configuration"
      subtitle="Configure machine hourly rates, setup, tooling, labour, overhead, and margin parameters."
    >
      <div className="space-y-6">
        {/* Process Rates */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Process Hourly, Setup, Tooling & Labour Rates (INR)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                <tr>
                  <th className="px-4 py-3">Process</th>
                  <th className="px-4 py-3">Machine ₹/hr</th>
                  <th className="px-4 py-3">Setup ₹</th>
                  <th className="px-4 py-3">Labour ₹/hr</th>
                  <th className="px-4 py-3">Tooling ₹</th>
                  <th className="px-4 py-3">Lead Days</th>
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {processes.map((p) => (
                  <ProcessRateRow key={p._id} proc={p} onSave={handleSaveProcess} />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Overhead / Margin / Allowance */}
        {config && (
          <form
            onSubmit={handleSaveGlobalConfig}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold">Overhead, Margin & Stock Allowance Parameters</h2>
            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Stock Allowance / Side (mm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.stockAllowancePerSideMm}
                  onChange={(e) => setConfig({ ...config, stockAllowancePerSideMm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Overhead Ratio (0.12 = 12%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={config.overheadPercent}
                  onChange={(e) => setConfig({ ...config, overheadPercent: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Profit Margin Ratio (0.18 = 18%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={config.profitMarginPercent}
                  onChange={(e) => setConfig({ ...config, profitMarginPercent: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Inspection Ratio (0.04 = 4%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={config.inspectionRatePercent}
                  onChange={(e) => setConfig({ ...config, inspectionRatePercent: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Packaging Base (INR)</label>
                <input
                  type="number"
                  value={config.packagingBaseInr}
                  onChange={(e) => setConfig({ ...config, packagingBaseInr: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Packaging Per Part (INR)</label>
                <input
                  type="number"
                  value={config.packagingPerPartInr}
                  onChange={(e) => setConfig({ ...config, packagingPerPartInr: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
            >
              <Save className="w-4 h-4" />
              Save Pricing Parameters
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

function ProcessRateRow({ proc, onSave }) {
  const [form, setForm] = useState({
    machineHourlyRateInr: proc.machineHourlyRateInr,
    setupCostInr: proc.setupCostInr,
    labourCostPerHourInr: proc.labourCostPerHourInr,
    toolingCostInr: proc.toolingCostInr,
    estimatedLeadTimeDays: proc.estimatedLeadTimeDays,
  });

  return (
    <tr>
      <td className="px-4 py-2.5 font-semibold">{proc.name}</td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={form.machineHourlyRateInr}
          onChange={(e) => setForm({ ...form, machineHourlyRateInr: Number(e.target.value) })}
          className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech"
        />
      </td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={form.setupCostInr}
          onChange={(e) => setForm({ ...form, setupCostInr: Number(e.target.value) })}
          className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech"
        />
      </td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={form.labourCostPerHourInr}
          onChange={(e) => setForm({ ...form, labourCostPerHourInr: Number(e.target.value) })}
          className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech"
        />
      </td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={form.toolingCostInr}
          onChange={(e) => setForm({ ...form, toolingCostInr: Number(e.target.value) })}
          className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech"
        />
      </td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={form.estimatedLeadTimeDays}
          onChange={(e) => setForm({ ...form, estimatedLeadTimeDays: Number(e.target.value) })}
          className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech"
        />
      </td>
      <td className="px-4 py-2.5 text-right">
        <button
          type="button"
          onClick={() => onSave(proc, form)}
          className="inline-flex items-center gap-1 rounded bg-slate-900 dark:bg-blue-600 text-white px-2.5 py-1 text-xs font-medium"
        >
          <Save className="w-3 h-3" /> Save
        </button>
      </td>
    </tr>
  );
}

