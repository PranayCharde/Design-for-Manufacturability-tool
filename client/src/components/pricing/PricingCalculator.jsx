import React from 'react';
import { Calculator, Clock, Info, Layers, Scale } from 'lucide-react';
import { formatInr, formatNumber } from '../../utils/formatters';
import { CostStackedBar } from '../common/EngineeringCharts';

export function PricingCalculator({ pricingResult, loading, quantity, onQuantityChange }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse space-y-3">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
      </div>
    );
  }

  if (!pricingResult?.pricing) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center text-xs text-slate-500">
        Select a material and manufacturing process to compute an instant cost estimate.
      </div>
    );
  }

  const { pricing, material, process } = pricingResult;
  const b = pricing.breakdown;

  const breakdownRows = [
    ['Raw Material (Finished Part)', b.rawMaterialCost],
    ['Stock Allowance & Wastage', b.materialWastageCost],
    ['Machining / Print Time (Indicative)', b.machiningCost],
    ['Machine Setup & Programming', b.setupCost],
    ['Tooling & Consumables', b.toolingCost],
    ['Operator Labour', b.labourCost],
    ['Surface Finishing', b.finishingCost],
    ['Quality Inspection', b.inspectionCost],
    ['Packaging & Handling', b.packagingCost],
    ['Manufacturing Overhead', b.overheadCost],
    ['Margin', b.profitMarginCost],
  ];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="p-5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Calculator className="w-4 h-4 text-blue-400" />
            <span>Estimated Manufacturing Quote</span>
            {material?.isDemoRate && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-medium">
                Demo INR Rates
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-4">
            <div>
              <span className="text-3xl font-bold font-tech">{formatInr(pricing.totalCost)}</span>
              <span className="text-xs text-slate-400 ml-2">total ({pricing.quantity} pcs)</span>
            </div>
            <div className="text-sm font-tech text-blue-300">
              {formatInr(pricing.unitCost)} / part
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-300" htmlFor="qty-input">
            Qty:
          </label>
          <input
            id="qty-input"
            type="number"
            min={1}
            max={100000}
            value={quantity}
            onChange={(e) => onQuantityChange(Math.max(1, Number(e.target.value) || 1))}
            className="w-24 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-tech text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-1">
            {[1, 10, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onQuantityChange(preset)}
                className={`px-2 py-1 rounded text-xs font-tech transition-colors ${
                  quantity === preset
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Physical & Time Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
        <div className="bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Scale className="w-3.5 h-3.5" /> Part Weight
          </p>
          <p className="text-sm font-bold font-tech text-slate-900 dark:text-white mt-0.5">
            {formatNumber(pricing.weightMetrics.finishedPartWeightKg * 1000, 1)} g
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Raw Stock Weight
          </p>
          <p className="text-sm font-bold font-tech text-slate-900 dark:text-white mt-0.5">
            {formatNumber(pricing.weightMetrics.rawStockWeightKg * 1000, 1)} g
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Cycle Time (Indicative)
          </p>
          <p className="text-sm font-bold font-tech text-slate-900 dark:text-white mt-0.5">
            {pricing.timeMetrics.indicativeHoursPerPart} hr / pc
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500">Est. Lead Time</p>
          <p className="text-sm font-bold font-tech text-emerald-600 dark:text-emerald-400 mt-0.5">
            {pricing.timeMetrics.estimatedLeadTimeDays} business days
          </p>
        </div>
      </div>

      {/* Cost Breakdown */}
      <div className="p-5 space-y-4">
        <CostStackedBar breakdown={b} />
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Detailed Cost Breakdown ({process?.name})
        </h4>
        <dl className="space-y-2">
          {breakdownRows.map(([label, val]) => (
            <div key={label} className="flex items-center justify-between text-xs">
              <dt className="text-slate-600 dark:text-slate-300">{label}</dt>
              <dd className="font-tech font-medium text-slate-900 dark:text-slate-100">{formatInr(val)}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-500 dark:text-slate-400">
          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <span>
            Machining hours are heuristic estimates derived from removal volume, surface area, and material machinability. Final quotations are validated by the backend pricing engine and locked as an immutable snapshot.
          </span>
        </div>
      </div>
    </div>
  );
}

