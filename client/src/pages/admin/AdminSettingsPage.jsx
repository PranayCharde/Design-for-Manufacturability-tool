import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { DEFAULT_DFM_THRESHOLDS } from '@shared/constants/dfmRules.js';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';

export function AdminSettingsPage() {
  const [config, setConfig] = useState(null);
  const [cncMinWall, setCncMinWall] = useState(DEFAULT_DFM_THRESHOLDS.cnc_milling.minWallThicknessMm);
  const [fdmMinWall, setFdmMinWall] = useState(DEFAULT_DFM_THRESHOLDS.fdm_3dp.minWallThicknessMm);

  useEffect(() => {
    api.get('/pricing/config').then((res) => {
      const c = res.config;
      setConfig(c);
      if (c?.dfmThresholds?.cnc_milling?.minWallThicknessMm) {
        setCncMinWall(c.dfmThresholds.cnc_milling.minWallThicknessMm);
      }
      if (c?.dfmThresholds?.fdm_3dp?.minWallThicknessMm) {
        setFdmMinWall(c.dfmThresholds.fdm_3dp.minWallThicknessMm);
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/admin/settings', {
        overheadPercent: Number(config.overheadPercent),
        profitMarginPercent: Number(config.profitMarginPercent),
        stockAllowancePerSideMm: Number(config.stockAllowancePerSideMm),
        dfmThresholds: {
          cnc_milling: { minWallThicknessMm: Number(cncMinWall) },
          fdm_3dp: { minWallThicknessMm: Number(fdmMinWall) },
        },
      });
      toast.success('Platform Settings Saved', 'DFM thresholds and global margins updated.');
    } catch (err) {
      toast.error('Save Failed', err.message);
    }
  };

  return (
    <AppShell title="DFM Thresholds & Platform Settings" subtitle="Configure global manufacturing margins and rule-based DFM tolerances.">
      {config && (
        <form
          onSubmit={handleSave}
          className="max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">CNC Milling Min Wall Thickness (mm)</label>
              <input
                type="number"
                step="0.1"
                value={cncMinWall}
                onChange={(e) => setCncMinWall(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">FDM 3DP Min Wall Thickness (mm)</label>
              <input
                type="number"
                step="0.1"
                value={fdmMinWall}
                onChange={(e) => setFdmMinWall(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Global Overhead Ratio</label>
              <input
                type="number"
                step="0.01"
                value={config.overheadPercent}
                onChange={(e) => setConfig({ ...config, overheadPercent: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Global Profit Margin Ratio</label>
              <input
                type="number"
                step="0.01"
                value={config.profitMarginPercent}
                onChange={(e) => setConfig({ ...config, profitMarginPercent: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-tech"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-5 py-2.5 text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            Save Global Settings
          </button>
        </form>
      )}
    </AppShell>
  );
}

