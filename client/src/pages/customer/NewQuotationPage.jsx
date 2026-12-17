import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { CADDropzone } from '../../components/cad/CADDropzone';
import { CADViewer3D } from '../../components/cad/CADViewer3D';
import { ModelInfoPanel } from '../../components/cad/ModelInfoPanel';
import { DFMReportView } from '../../components/dfm/DFMReportView';
import { PricingCalculator } from '../../components/pricing/PricingCalculator';
import { useCadProcessor } from '../../hooks/useCadProcessor';
import { useCadWorkspaceStore } from '../../store/cadWorkspaceStore';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';

export function NewQuotationPage() {
  const navigate = useNavigate();
  const { processFile, processing, progress } = useCadProcessor();
  const {
    rawFile,
    fileMeta,
    meshBuffers,
    geometrySummary,
    savedCadModel,
    latestAnalysis,
    selectedProcessCode,
    selectedMaterialId,
    quantity,
    finishingCode,
    setWorkspaceData,
  } = useCadWorkspaceStore();

  const [units, setUnits] = useState(fileMeta?.units || 'mm');
  const [materials, setMaterials] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [pricingResult, setPricingResult] = useState(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Load catalog on mount
  useEffect(() => {
    Promise.all([api.get('/materials?available=true'), api.get('/processes')])
      .then(([mRes, pRes]) => {
        const mats = mRes.materials || [];
        const procs = pRes.processes || [];
        setMaterials(mats);
        setProcesses(procs);
        if (!selectedMaterialId && mats.length > 0) {
          setWorkspaceData({ selectedMaterialId: mats[0]._id });
        }
      })
      .catch((err) => toast.error('Catalog Error', err.message));
  }, [selectedMaterialId, setWorkspaceData]);

  const selectedProcess = useMemo(
    () => processes.find((p) => p.code === selectedProcessCode) || processes[0] || null,
    [processes, selectedProcessCode]
  );

  // Recalculate pricing when geometry, material, process, qty, or finishing changes
  useEffect(() => {
    if (!geometrySummary || !selectedMaterialId || !selectedProcess?._id) return;
    setPricingLoading(true);
    api
      .post('/pricing/calculate', {
        ...(savedCadModel?._id ? { cadModelId: savedCadModel._id } : { geometry: geometrySummary }),
        materialId: selectedMaterialId,
        processId: selectedProcess._id,
        quantity,
        finishingCode,
      })
      .then((res) => setPricingResult(res))
      .catch((err) => toast.error('Pricing Error', err.message))
      .finally(() => setPricingLoading(false));
  }, [geometrySummary, savedCadModel, selectedMaterialId, selectedProcess, quantity, finishingCode]);

  const handleFileSelected = async (file) => {
    await processFile(file, {
      units,
      processCode: selectedProcessCode,
      materialId: selectedMaterialId || null,
      persistToServer: true,
    });
  };

  const handleProcessChange = async (newCode) => {
    setWorkspaceData({ selectedProcessCode: newCode, finishingCode: '' });
    if (savedCadModel?._id) {
      try {
        const res = await api.post(`/cad/${savedCadModel._id}/reanalyze`, {
          processCode: newCode,
          materialId: selectedMaterialId || null,
        });
        setWorkspaceData({ latestAnalysis: res.analysis });
      } catch (err) {
        toast.error('DFM Re-evaluation Failed', err.message);
      }
    }
  };

  const handleCreateQuote = async (status) => {
    if (!savedCadModel?._id || !selectedMaterialId || !selectedProcess?._id) {
      toast.warning('Missing Information', 'Please upload a CAD model and select a material & process first.');
      return;
    }
    setSubmittingQuote(true);
    try {
      // Upload source CAD binary privately to server storage on quote submission/draft
      if (rawFile && !savedCadModel.storageKey) {
        const buf = await rawFile.arrayBuffer();
        const uploaded = await api.uploadRaw(`/cad/${savedCadModel._id}/file`, buf);
        setWorkspaceData({
          savedCadModel: { ...savedCadModel, storageKey: uploaded.storageKey },
        });
      }

      const { quotation } = await api.post('/quotes', {
        cadModelId: savedCadModel._id,
        analysisId: latestAnalysis?._id || null,
        materialId: selectedMaterialId,
        processId: selectedProcess._id,
        quantity,
        finishingCode,
        customerNotes,
        status,
      });
      toast.success('Quotation Generated', `Quote ${quotation.quoteNumber} created.`);
      navigate(`/app/quotes/${quotation._id}`);
    } catch (err) {
      toast.error('Quotation Failed', err.message);
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <AppShell
      title="New Manufacturing Quotation"
      subtitle="Upload CAD geometry, inspect DFM rules, select material & process, and lock an INR quotation."
      actions={
        geometrySummary && (
          <Link
            to="/app/compare"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-blue-500"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            Compare All Options
          </Link>
        )
      }
    >
      <div className="space-y-6">
        {/* Step 1: CAD Upload */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            1. Upload 3D CAD / 2D DXF Model
          </h2>
          <CADDropzone
            onFileSelected={handleFileSelected}
            processing={processing}
            progress={progress}
            units={units}
            onUnitsChange={setUnits}
          />
        </section>

        {/* Step 2: 3D Viewer + Geometry Metadata */}
        {geometrySummary && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <CADViewer3D meshBuffers={meshBuffers} filename={fileMeta?.name} />
            </div>
            <div className="lg:col-span-4">
              <ModelInfoPanel fileMeta={fileMeta} geometrySummary={geometrySummary} />
            </div>
          </div>
        )}

        {/* Step 3: Process, Material, Finishing Selection & Live Pricing (always visible so users can pre-select material & process) */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. Manufacturing Specification
                </h2>
                <Link to="/app/materials" className="text-[11px] font-semibold text-blue-600 hover:underline">
                  Browse Materials
                </Link>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Manufacturing Process
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {processes.map((proc) => (
                    <button
                      key={proc._id}
                      type="button"
                      onClick={() => handleProcessChange(proc.code)}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        selectedProcessCode === proc.code
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">{proc.name}</div>
                      <div className="text-[11px] font-tech text-slate-500 dark:text-slate-400">
                        {proc.constraints?.toleranceMm} · {proc.estimatedLeadTimeDays}d
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="mat-select">
                  Engineering Material
                </label>
                <select
                  id="mat-select"
                  value={selectedMaterialId}
                  onChange={(e) => setWorkspaceData({ selectedMaterialId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
                >
                  {materials.length === 0 && <option value="">Loading materials...</option>}
                  {materials.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.category}) — ₹{m.pricePerKgInr}/kg {m.isDemoRate ? '[Demo]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {selectedProcess?.finishingOptions?.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="finish-select">
                    Surface Finishing
                  </label>
                  <select
                    id="finish-select"
                    value={finishingCode}
                    onChange={(e) => setWorkspaceData({ finishingCode: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
                  >
                    <option value="">Standard / As Processed</option>
                    {selectedProcess.finishingOptions.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.name} (+₹{f.baseCostInr} + ₹{f.ratePerCm2Inr}/cm²)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="quote-notes">
                  Tolerance / Inspection Notes (Optional)
                </label>
                <textarea
                  id="quote-notes"
                  rows={3}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Specify critical threads, GD&T tolerances, or material certificates..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              {!geometrySummary && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Upload or load a sample CAD file in Step 1 to calculate pricing and submit a quote.
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={!geometrySummary || submittingQuote || pricingLoading}
                  onClick={() => handleCreateQuote('Submitted')}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white py-2.5 px-4 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {submittingQuote ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submit Quotation Request
                </button>
                <button
                  type="button"
                  disabled={!geometrySummary || submittingQuote || pricingLoading}
                  onClick={() => handleCreateQuote('Draft')}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  Save Draft
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <PricingCalculator
              pricingResult={pricingResult}
              loading={pricingLoading}
              quantity={quantity}
              onQuantityChange={(q) => setWorkspaceData({ quantity: q })}
            />
          </div>
        </div>

        {/* Step 4: DFM Analysis Report */}
        {latestAnalysis && (
          <section>
            <DFMReportView
              analysis={latestAnalysis}
              availableProcesses={processes}
              onProcessSwitch={handleProcessChange}
            />
          </section>
        )}
      </div>
    </AppShell>
  );
}

